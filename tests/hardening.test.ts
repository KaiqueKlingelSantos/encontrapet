import assert from "node:assert/strict";
import { test } from "node:test";
import { securityHeaders } from "../lib/server/headers.ts";
import { signToken } from "../lib/server/session.ts";
import { app, DAY, START } from "./helpers.ts";

const session = async (secret: string, payload: object) => `ep_session=${await signToken(payload, secret, DAY, START)}`;

test("sair de todos os aparelhos invalida as sessões já emitidas", async () => {
  const t = app();
  await t.user("ana");
  const old = await session(t.env.SESSION_SECRET, { sub: "ana" });
  assert.equal((await t.call("GET", "/api/me", { headers: { cookie: old } })).data.user.name, "Pessoa ana");

  const done = await t.call("POST", "/api/account/logout-all", { headers: { cookie: old } });
  assert.equal(done.status, 200);
  assert.match(done.headers.get("set-cookie") ?? "", /ep_session=;.*Max-Age=0/);

  assert.equal((await t.call("GET", "/api/me", { headers: { cookie: old } })).data.user, null, "cookie antigo não vale mais");
  assert.equal((await t.call("GET", "/api/listings/mine", { headers: { cookie: old } })).status, 401);
  const fresh = await session(t.env.SESSION_SECRET, { sub: "ana", v: 1 });
  assert.equal((await t.call("GET", "/api/me", { headers: { cookie: fresh } })).data.user.name, "Pessoa ana", "novo login funciona");
});

test("sair de todos os aparelhos exige login e não afeta outras pessoas", async () => {
  const t = app();
  await t.user("ana");
  await t.user("bia");
  assert.equal((await t.call("POST", "/api/account/logout-all")).status, 401);
  await t.call("POST", "/api/account/logout-all", { as: "ana" });
  assert.equal((await t.call("GET", "/api/me", { as: "bia" })).data.user.name, "Pessoa bia");
});

test("robots.txt bloqueia áreas privadas e aponta o sitemap", async () => {
  const t = app();
  const response = await t.raw("/robots.txt");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/plain/);
  const text = await response.text();
  for (const path of ["/admin", "/api/", "/auth/", "/meus-anuncios"]) assert.match(text, new RegExp(`Disallow: ${path}`));
  assert.match(text, /Sitemap: https:\/\/encontrapet\.test\/sitemap\.xml/);
});

test("sitemap.xml lista páginas públicas e só anúncios ativos", async () => {
  const t = app();
  await t.user("ana");
  await t.user("admin", "admin@example.com");
  const active = await t.publish("ana");
  const resolved = await t.publish("ana", {}, 2);
  await t.call("POST", `/api/listings/${resolved.id}/resolve`, { as: "ana" });
  const pending = await t.publish("ana", { status: "adoption", age: "2 a 6 meses", neutered: "Não", vaccinated: "Parcialmente", donation: true, eventDate: "", reference: "" }, 3);

  const response = await t.raw("/sitemap.xml");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /xml/);
  const xml = await response.text();
  assert.match(xml, /<loc>https:\/\/encontrapet\.test\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/encontrapet\.test\/adocao<\/loc>/);
  assert.match(xml, new RegExp(`/animais/${active.id}</loc>`));
  assert.doesNotMatch(xml, new RegExp(resolved.id), "encerrado não entra");
  assert.doesNotMatch(xml, new RegExp(pending.id), "adoção aguardando análise não entra");
  assert.doesNotMatch(xml, /\/admin|meus-anuncios/);
});

test("cabeçalhos: CSP só em produção (https), sem liberar scripts de terceiros além da análise de visitas", () => {
  assert.equal(securityHeaders("http://localhost:5173")["content-security-policy"], undefined, "desenvolvimento local sem CSP");
  assert.equal(securityHeaders("https://x-5173.app.github.dev", true)["content-security-policy"], undefined, "modo dev em https (Codespaces) sem CSP");
  const csp = securityHeaders("https://encontrapet.com.br")["content-security-policy"] ?? "";
  for (const rule of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self' https://accounts.google.com"]) {
    assert.ok(csp.includes(rule), `falta ${rule}`);
  }
  assert.match(csp, /script-src 'self' 'unsafe-inline' https:\/\/static\.cloudflareinsights\.com;/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.equal(securityHeaders("https://encontrapet.com.br")["x-frame-options"], "DENY");
});
