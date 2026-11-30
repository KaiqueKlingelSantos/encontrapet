import assert from "node:assert/strict";
import test from "node:test";
import { handle } from "../lib/server/router.ts";
import { purge } from "../lib/server/maintenance.ts";
import { signToken } from "../lib/server/session.ts";
import { jpeg, testEnv } from "./helpers.ts";

const START = Date.parse("2026-11-30T15:00:00Z");
const DAY = 86_400_000;

type Options = { as?: string; body?: unknown; raw?: Uint8Array; origin?: string | null; headers?: Record<string, string> };

function app() {
  const env = testEnv();
  let now = START;
  const call = async (method: string, path: string, options: Options = {}) => {
    const headers = new Headers({ "cf-connecting-ip": `10.0.0.${(options.as ?? "anon").length}`, ...options.headers });
    if (options.origin !== null && method !== "GET") headers.set("origin", options.origin ?? env.SITE_URL);
    if (options.as) headers.set("cookie", `ep_session=${await signToken({ sub: options.as }, env.SESSION_SECRET, DAY, now)}`);
    let body: BodyInit | undefined;
    if (options.raw) { body = options.raw as Uint8Array<ArrayBuffer>; headers.set("content-type", "image/jpeg"); }
    else if (options.body) { body = JSON.stringify(options.body); headers.set("content-type", "application/json"); }
    const response = await handle(new Request(env.SITE_URL + path, { method, headers, body }), env, { now: () => now });
    const type = response.headers.get("content-type") ?? "";
    return { status: response.status, headers: response.headers, data: type.includes("json") ? await response.json() as any : null };
  };
  const user = async (id: string, email = `${id}@example.com`, accept = true) => {
    await env.DB.prepare("INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?)").bind(id, email, `Pessoa ${id}`, now).run();
    if (accept) assert.equal((await call("POST", "/api/terms", { as: id, body: { accept: true, adult: true } })).status, 200);
  };
  const publish = async (as: string, changes: Record<string, unknown> = {}, seed = 1) => {
    const photo = await call("POST", "/api/photos", { as, raw: jpeg(seed) });
    assert.equal(photo.status, 201, JSON.stringify(photo.data));
    const created = await call("POST", "/api/listings", { as, body: { status: "lost", name: "Thor", species: "Cachorro", color: "Caramelo", size: "Médio", gender: "Macho", neighborhood: "Centro", city: "Ourinhos", reference: "Praça", eventDate: "2026-11-29", description: "Coleira azul", contactName: "Ana", contactPhone: "14999998888", photoKey: photo.data.key, ...changes } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    return { id: created.data.id as string, photoKey: photo.data.key as string };
  };
  return { env, call, user, publish, advance: (ms: number) => { now += ms; }, time: () => now };
}

test("cabeçalho de e-mail forjado não autentica ninguém", async () => {
  const { call } = app();
  const response = await call("GET", "/api/me", { headers: { "x-authenticated-user-email": "admin@example.com" } });
  assert.equal(response.data.user, null);
});

test("escrita vinda de outro site é bloqueada", async () => {
  const { call, user } = app();
  await user("ana");
  assert.equal((await call("POST", "/api/photos", { as: "ana", raw: jpeg(), origin: "https://mal.com" })).status, 403);
  assert.equal((await call("POST", "/api/photos", { as: "ana", raw: jpeg(), origin: null })).status, 403);
});

test("publicar exige login e aceite dos termos por maior de idade", async () => {
  const { call, user } = app();
  assert.equal((await call("POST", "/api/photos", { raw: jpeg() })).status, 401);
  await user("ana", "ana@example.com", false);
  assert.equal((await call("POST", "/api/photos", { as: "ana", raw: jpeg() })).status, 403);
  assert.equal((await call("POST", "/api/terms", { as: "ana", body: { accept: true, adult: false } })).status, 400);
});

test("anúncio publicado aparece na lista sem telefone nem e-mail", async () => {
  const { call, user, publish } = app();
  await user("ana");
  const { id } = await publish("ana");
  const list = await call("GET", "/api/listings");
  assert.equal(list.data.listings.length, 1);
  assert.equal(list.data.listings[0].id, id);
  const detail = await call("GET", `/api/listings/${id}`);
  const text = JSON.stringify([list.data, detail.data]);
  assert.doesNotMatch(text, /99999|example\.com|contactPhone|owner/);
});

test("filtros e busca funcionam, e resolvidos não escondem ativos antigos", async () => {
  const { call, user, publish, advance } = app();
  await user("ana");
  await publish("ana", { name: "Antigo" });
  for (let index = 0; index < 3; index++) {
    advance(1000);
    const { id } = await publish("ana", { name: `Gato ${index}`, species: "Gato" });
    await call("POST", `/api/listings/${id}/resolve`, { as: "ana" });
  }
  const list = await call("GET", "/api/listings?limit=1");
  assert.deepEqual(list.data.listings.map((item: any) => item.name), ["Antigo"]);
  assert.equal((await call("GET", "/api/listings?species=Gato")).data.listings.length, 0);
  assert.equal((await call("GET", "/api/listings?q=antig")).data.listings.length, 1);
  assert.equal((await call("GET", "/api/listings?q=%25")).data.listings.length, 0);
  assert.deepEqual((await call("GET", "/api/stats")).data, { active: 1, reunited: 3 });
});

test("ninguém publica com a foto de outra pessoa nem reaproveita foto", async () => {
  const { call, user, publish } = app();
  await user("ana"); await user("bia");
  const { photoKey } = await publish("ana");
  const body = { status: "seen", species: "Cachorro", color: "x", size: "Médio", gender: "Macho", neighborhood: "x", city: "x", reference: "x", eventDate: "2026-11-29", description: "x", contactName: "x", contactPhone: "14999998888", photoKey };
  assert.equal((await call("POST", "/api/listings", { as: "bia", body })).status, 400);
  assert.equal((await call("POST", "/api/listings", { as: "ana", body })).status, 400);
});

test("dados inválidos devolvem o campo com problema", async () => {
  const { call, user } = app();
  await user("ana");
  const response = await call("POST", "/api/listings", { as: "ana", body: { status: "lost" } });
  assert.equal(response.status, 400);
  assert.ok(response.data.field);
});

test("só o dono resolve ou exclui; excluir apaga a foto", async () => {
  const { env, call, user, publish } = app();
  await user("ana"); await user("bia");
  const { id, photoKey } = await publish("ana");
  assert.equal((await call("POST", `/api/listings/${id}/resolve`, { as: "bia" })).status, 404);
  assert.equal((await call("DELETE", `/api/listings/${id}`, { as: "bia" })).status, 404);
  assert.equal((await call("DELETE", `/api/listings/${id}`, { as: "ana" })).status, 200);
  assert.equal(env.files.has(photoKey), false);
  assert.equal((await call("GET", `/api/listings/${id}`)).status, 404);
});

test("contato só com login, e há limite contra coleta em massa", async () => {
  const { call, user, publish } = app();
  await user("ana"); await user("bia");
  const { id } = await publish("ana");
  assert.equal((await call("POST", `/api/listings/${id}/contact`)).status, 401);
  const contact = await call("POST", `/api/listings/${id}/contact`, { as: "bia" });
  assert.match(contact.data.whatsapp, /^https:\/\/wa\.me\/5514999998888\?text=/);
  let last = 200;
  for (let index = 0; index < 25; index++) last = (await call("POST", `/api/listings/${id}/contact`, { as: "bia" })).status;
  assert.equal(last, 429);
});

test("pista chega ao dono do anúncio e a mais ninguém", async () => {
  const { call, user, publish } = app();
  await user("ana"); await user("bia");
  const { id } = await publish("ana");
  assert.equal((await call("POST", `/api/listings/${id}/sightings`, { as: "bia", body: { place: "Rua 9", message: "Vi às 10h" } })).status, 201);
  const mine = await call("GET", "/api/listings/mine", { as: "ana" });
  assert.equal(mine.data.listings[0].sightings[0].message, "Vi às 10h");
  assert.deepEqual((await call("GET", "/api/listings/mine", { as: "bia" })).data.listings, []);
});

test("busca por foto traz o mais parecido primeiro, só do lado oposto, sem guardar a foto", async () => {
  const { env, call, user, publish } = app();
  await user("ana");
  const near = await publish("ana", { status: "seen", name: "Perto" }, 10);
  const far = await publish("ana", { status: "seen", name: "Longe" }, 40);
  await publish("ana", { status: "lost", name: "Mesmo lado" }, 11);
  await publish("ana", { status: "seen", species: "Gato", name: "Outra espécie" }, 11);
  const files = env.files.size;
  const result = await call("POST", "/api/match?looking=seen&species=Cachorro", { raw: jpeg(11) });
  assert.equal(result.status, 200);
  assert.deepEqual(result.data.matches.map((item: any) => item.id), [near.id, far.id]);
  assert.equal(env.files.size, files);
});

test("com a IA fora do ar a publicação funciona e a busca avisa", async () => {
  const { env, call, user, publish } = app();
  await user("ana");
  const working = env.AI.run;
  env.AI.run = async () => { throw new Error("fora"); };
  await publish("ana", { status: "seen" }, 10);
  assert.equal((await call("POST", "/api/match?looking=seen&species=Cachorro", { raw: jpeg(10) })).status, 503);
  env.AI.run = working;
  await purge(env, START);
  assert.equal((await call("POST", "/api/match?looking=seen&species=Cachorro", { raw: jpeg(10) })).data.matches.length, 1);
});

test("busca por foto tem limite por visitante", async () => {
  const { call } = app();
  let last = 200;
  for (let index = 0; index < 16; index++) last = (await call("POST", "/api/match?looking=seen&species=Cachorro", { raw: jpeg() })).status;
  assert.equal(last, 429);
});

test("foto grande demais ou que não é JPEG é recusada", async () => {
  const { call, user } = app();
  await user("ana");
  assert.equal((await call("POST", "/api/photos", { as: "ana", raw: new Uint8Array([1, 2, 3]) })).status, 415);
  assert.equal((await call("POST", "/api/photos", { as: "ana", raw: new Uint8Array(4 * 1024 * 1024 + 1) })).status, 413);
});

test("denúncia gera protocolo, a decisão é fundamentada e pode ser contestada", async () => {
  const { call, user, publish } = app();
  await user("ana"); await user("admin");
  const { id, photoKey } = await publish("ana");
  const report = await call("POST", "/api/reports", { body: { listingId: id, reporterName: "Caio", reporterEmail: "caio@x.com", reason: "golpe", details: "Pede dinheiro" } });
  assert.equal(report.status, 201);
  const path = `/api/reports/${report.data.protocol}`;
  assert.equal((await call("GET", path)).data.status, "open");
  assert.equal((await call("GET", "/api/admin/reports", { as: "ana" })).status, 403);
  assert.equal((await call("GET", "/api/admin/reports", { as: "admin" })).data.reports.length, 1);
  const decide = `/api/admin/reports/${report.data.protocol}`;
  assert.equal((await call("POST", decide, { as: "admin", body: { action: "remove", note: "" } })).status, 400);
  assert.equal((await call("POST", decide, { as: "admin", body: { action: "remove", note: "Pedido de dinheiro" } })).status, 200);
  assert.equal((await call("GET", `/api/listings/${id}`)).status, 404);
  assert.equal((await call("GET", `/api/photos/${photoKey}`)).status, 404);
  // Para julgar uma contestação, a administração precisa continuar vendo a foto.
  assert.equal((await call("GET", `/api/photos/${photoKey}`, { as: "admin" })).status, 200);
  const mine = await call("GET", "/api/listings/mine", { as: "ana" });
  assert.equal(mine.data.listings[0].moderation[0].note, "Pedido de dinheiro");
  const status = await call("GET", path);
  assert.doesNotMatch(JSON.stringify(status.data), /Caio|caio@/);
  assert.equal((await call("POST", `${path}/contest`, { body: { text: "Não é golpe" } })).status, 200);
  assert.equal((await call("GET", "/api/admin/reports", { as: "admin" })).data.reports[0].contest, "Não é golpe");
  await call("POST", decide, { as: "admin", body: { action: "keep", note: "Contestação aceita" } });
  assert.equal((await call("GET", `/api/listings/${id}`)).status, 200);
});

test("excluir um anúncio removido pela moderação não o traz de volta", async () => {
  const { call, user, publish } = app();
  await user("ana"); await user("admin");
  const { id } = await publish("ana");
  const report = await call("POST", "/api/reports", { body: { listingId: id, reporterName: "C", reporterEmail: "c@x.com", reason: "falso", details: "x" } });
  await call("POST", `/api/admin/reports/${report.data.protocol}`, { as: "admin", body: { action: "remove", note: "falso" } });
  assert.equal((await call("POST", `/api/listings/${id}/resolve`, { as: "ana" })).status, 404);
});

test("patrocinador aparece só durante a veiculação, conta cliques e fica registrado por 1 ano", async () => {
  const { env, call, user, advance, time } = app();
  await user("admin"); await user("ana");
  const body = { name: "Pet Shop Exemplo", tagline: "Banho e tosa", url: "https://exemplo.com.br", advertiserDocument: "12.345.678/0001-90", advertiserContact: "loja@exemplo.com.br", days: 30 };
  assert.equal((await call("POST", "/api/admin/sponsors", { as: "ana", body })).status, 403);
  const created = await call("POST", "/api/admin/sponsors", { as: "admin", body });
  assert.equal(created.status, 201);
  const publicList = await call("GET", "/api/sponsors");
  assert.equal(publicList.data.sponsors.length, 1);
  assert.doesNotMatch(JSON.stringify(publicList.data), /12345678|loja@/);
  const visit = await call("GET", `/api/sponsors/${created.data.id}/visit`);
  assert.equal(visit.status, 302);
  assert.equal(visit.headers.get("location"), "https://exemplo.com.br");
  assert.equal((await call("GET", "/api/admin/sponsors", { as: "admin" })).data.sponsors[0].clicks, 1);
  await call("POST", `/api/admin/sponsors/${created.data.id}/end`, { as: "admin" });
  assert.equal((await call("GET", "/api/sponsors")).data.sponsors.length, 0);
  const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM sponsors").first<{ n: number }>())!.n;
  advance(300 * DAY); await purge(env, time()); assert.equal(await count(), 1);
  advance(70 * DAY); await purge(env, time()); assert.equal(await count(), 0);
});

test("titular exporta os próprios dados e exclui a conta; registros legais permanecem", async () => {
  const { env, call, user, publish } = app();
  await user("ana"); await user("bia");
  const { id, photoKey } = await publish("ana");
  await call("POST", `/api/listings/${id}/sightings`, { as: "bia", body: { place: "Rua", message: "Vi" } });
  const exported = await call("GET", "/api/account/export", { as: "ana" });
  assert.equal(exported.data.user.email, "ana@example.com");
  assert.equal(exported.data.listings.length, 1);
  assert.equal((await call("DELETE", "/api/account", { as: "ana" })).status, 200);
  assert.equal(env.files.has(photoKey), false);
  assert.equal((await call("GET", "/api/me", { as: "ana" })).data.user, null);
  const count = async (table: string) => (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n;
  assert.equal(await count("listings"), 0);
  assert.equal(await count("sightings"), 0);
  assert.ok((await count("access_logs")) > 0);
});

test("registros de acesso guardam IP e porta e são apagados só depois de 6 meses", async () => {
  const { env, call, user, advance, time } = app();
  await user("ana", "ana@example.com", false);
  await call("POST", "/api/terms", { as: "ana", body: { accept: true, adult: true }, headers: { "x-client-port": "51000" } });
  const log = await env.DB.prepare("SELECT ip, port FROM access_logs").first<{ ip: string; port: string }>();
  assert.deepEqual({ ...log }, { ip: "10.0.0.3", port: "51000" });
  const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM access_logs").first<{ n: number }>())!.n;
  advance(180 * DAY); await purge(env, time()); assert.equal(await count(), 1);
  advance(10 * DAY); await purge(env, time()); assert.equal(await count(), 0);
});

test("foto enviada e nunca publicada é apagada depois de um dia", async () => {
  const { env, call, user, advance, time } = app();
  await user("ana");
  const photo = await call("POST", "/api/photos", { as: "ana", raw: jpeg() });
  assert.equal((await call("GET", `/api/photos/${photo.data.key}`)).status, 404);
  advance(2 * DAY); await purge(env, time());
  assert.equal(env.files.size, 0);
});

test("login com Google cria sessão e rejeita retorno sem o state correto", async () => {
  const { env, call } = app();
  const start = await call("GET", "/auth/login?return_to=/publicar");
  assert.equal(start.status, 302);
  const google = new URL(start.headers.get("location")!);
  const cookie = start.headers.get("set-cookie")!.split(";")[0];
  assert.match(start.headers.get("set-cookie")!, /HttpOnly.*SameSite=Lax|SameSite=Lax.*HttpOnly/);
  const idToken = `x.${Buffer.from(JSON.stringify({ iss: "accounts.google.com", aud: "client-id", exp: START / 1000 + 60, nonce: google.searchParams.get("nonce"), sub: "g-1", email: "nova@example.com", email_verified: true, name: "Nova" })).toString("base64url")}.y`;
  const deps = { now: () => START, fetch: (async () => Response.json({ id_token: idToken })) as typeof fetch };
  const wrong = await handle(new Request(`${env.SITE_URL}/auth/callback?code=c&state=errado`, { headers: { cookie } }), env, deps);
  assert.match(wrong.headers.get("location")!, /erro=login/);
  assert.doesNotMatch(wrong.headers.get("set-cookie") ?? "", /ep_session=ey/);
  const done = await handle(new Request(`${env.SITE_URL}/auth/callback?code=c&state=${google.searchParams.get("state")}`, { headers: { cookie } }), env, deps);
  assert.equal(done.headers.get("location"), `${env.SITE_URL}/publicar`);
  const session = done.headers.getSetCookie().find((value) => value.startsWith("ep_session="))!.split(";")[0];
  const me = await handle(new Request(`${env.SITE_URL}/api/me`, { headers: { cookie: session } }), env, deps);
  assert.equal(((await me.json()) as any).user.name, "Nova");
});

test("rota desconhecida responde 404 e erro interno não vaza detalhes", async () => {
  const { env, call } = app();
  assert.equal((await call("GET", "/api/nada")).status, 404);
  env.DB.prepare = () => { throw new Error("SQLITE segredo interno"); };
  const broken = await call("GET", "/api/listings");
  assert.equal(broken.status, 500);
  assert.doesNotMatch(JSON.stringify(broken.data), /segredo/);
});
