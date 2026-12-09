import assert from "node:assert/strict";
import { test } from "node:test";
import { app, jpeg } from "./helpers.ts";

// Matriz de permissões: cada rota protegida é chamada por visitante, por outra pessoa e pelo dono ou administrador.

const ADMIN_ROUTES: [string, string][] = [
  ["GET", "/api/admin/reports"],
  ["POST", "/api/admin/reports/abc123"],
  ["GET", "/api/admin/sponsors"],
  ["POST", "/api/admin/sponsors"],
  ["POST", "/api/admin/sponsors/abc123/end"],
  ["GET", "/api/admin/adoptions"],
  ["POST", "/api/admin/adoptions/abc123"],
  ["GET", "/api/admin/products"],
  ["POST", "/api/admin/products"],
  ["POST", "/api/admin/products/abc123/end"],
];

const ADOPTION = { status: "adoption", age: "2 a 6 meses", neutered: "Não", vaccinated: "Parcialmente", donation: true, eventDate: "", reference: "" };

test("rotas de administração: 401 para visitante e 403 para quem não é administrador", async () => {
  const t = app();
  await t.user("ana");
  for (const [method, path] of ADMIN_ROUTES) {
    const body = method === "POST" ? {} : undefined;
    assert.equal((await t.call(method, path, { body })).status, 401, `${method} ${path} sem login`);
    assert.equal((await t.call(method, path, { as: "ana", body })).status, 403, `${method} ${path} como usuária comum`);
  }
});

test("administrador é reconhecido mesmo com maiúsculas no e-mail", async () => {
  const t = app({ ADMIN_EMAILS: " Admin@Example.com " });
  await t.user("chefe", "ADMIN@example.com");
  assert.equal((await t.call("GET", "/api/admin/reports", { as: "chefe" })).status, 200);
});

test("ninguém encerra nem apaga anúncio de outra pessoa", async () => {
  const t = app();
  await t.user("ana");
  await t.user("bia");
  await t.user("admin", "admin@example.com");
  const { id } = await t.publish("ana");
  for (const as of ["bia", "admin"]) {
    assert.equal((await t.call("POST", `/api/listings/${id}/resolve`, { as })).status, 404, `${as} encerrando`);
    assert.equal((await t.call("DELETE", `/api/listings/${id}`, { as })).status, 404, `${as} apagando`);
  }
  assert.equal((await t.call("DELETE", `/api/listings/${id}`)).status, 401);
  assert.equal((await t.call("GET", `/api/listings/${id}`)).data.state, "active", "anúncio continua no ar");
});

test("não dá para publicar usando a foto enviada por outra pessoa", async () => {
  const t = app();
  await t.user("ana");
  await t.user("bia");
  const upload = await t.call("POST", "/api/photos", { as: "ana", raw: jpeg() });
  assert.equal(upload.status, 201);
  const stolen = await t.call("POST", "/api/listings", { as: "bia", body: { status: "lost", name: "Thor", species: "Cachorro", color: "Caramelo", size: "Médio", gender: "Macho", neighborhood: "Centro", city: "Ourinhos", reference: "Praça", eventDate: "2026-11-29", description: "Coleira azul", contactName: "Bia", contactPhone: "14999998888", photoKey: upload.data.key } });
  assert.equal(stolen.status, 400);
  assert.equal(stolen.data.field, "photoKey");
});

test("anúncio fora do ar: só o dono e a administração veem foto e dados", async () => {
  const t = app();
  await t.user("ong");
  await t.user("bia");
  await t.user("admin", "admin@example.com");
  const { id } = await t.publish("ong", ADOPTION);
  const listing = (await t.call("GET", "/api/listings/mine", { as: "ong" })).data.listings.find((item: { id: string }) => item.id === id);
  assert.equal(listing.state, "pending");

  assert.equal((await t.call("GET", `/api/listings/${id}`)).status, 404, "adoção em análise não é pública");
  assert.equal((await t.call("GET", listing.photoUrl, { as: "bia" })).status, 404, "foto escondida de terceiros");
  assert.equal((await t.call("GET", listing.photoUrl)).status, 404, "foto escondida de visitantes");
  assert.equal((await t.call("GET", listing.photoUrl, { as: "ong" })).status, 200, "dono vê a foto");
  assert.equal((await t.call("GET", listing.photoUrl, { as: "admin" })).status, 200, "administração vê a foto");
  assert.equal((await t.call("POST", `/api/listings/${id}/contact`, { as: "bia" })).status, 404, "sem contato antes da aprovação");
});

test("Minha conta, exportação e exclusão só alcançam os próprios dados", async () => {
  const t = app();
  await t.user("ana");
  await t.user("bia");
  const ana = await t.publish("ana");
  const bia = await t.publish("bia", {}, 2);

  const mine = (await t.call("GET", "/api/listings/mine", { as: "bia" })).data.listings.map((item: { id: string }) => item.id);
  assert.deepEqual(mine, [bia.id]);

  const exported = (await t.call("GET", "/api/account/export", { as: "bia" })).data;
  assert.equal(exported.user.email, "bia@example.com");
  assert.deepEqual(exported.listings.map((item: { id: string }) => item.id), [bia.id]);
  assert.doesNotMatch(JSON.stringify(exported), /ana@example\.com/);

  assert.equal((await t.call("DELETE", "/api/account", { as: "bia" })).status, 200);
  assert.equal((await t.call("GET", `/api/listings/${ana.id}`)).status, 200, "anúncio de outra pessoa intacto");
  assert.equal((await t.call("GET", `/api/listings/${bia.id}`)).status, 404);
});

test("listagens e detalhes públicos nunca trazem telefone, e-mail ou dono", async () => {
  const t = app();
  await t.user("ana");
  const { id } = await t.publish("ana");
  const publicText = JSON.stringify([(await t.call("GET", "/api/listings")).data, (await t.call("GET", `/api/listings/${id}`)).data]);
  assert.doesNotMatch(publicText, /ana@example\.com|owner|contact_phone|contactPhone|\(14\)|14 9/);
});

test("pistas enviadas só aparecem para o dono do anúncio", async () => {
  const t = app();
  await t.user("ana");
  await t.user("bia");
  await t.user("caio");
  const { id } = await t.publish("ana");
  const sent = await t.call("POST", `/api/listings/${id}/sightings`, { as: "bia", body: { place: "Praça central", message: "Vi perto da fonte", phone: "14999990000" } });
  assert.equal(sent.status, 201);
  const owner = (await t.call("GET", "/api/listings/mine", { as: "ana" })).data.listings[0];
  assert.equal(owner.sightings.length, 1);
  assert.deepEqual((await t.call("GET", "/api/listings/mine", { as: "caio" })).data.listings, []);
  assert.doesNotMatch(JSON.stringify((await t.call("GET", "/api/listings/mine", { as: "bia" })).data), /Praça central/, "quem enviou não vê a lista de pistas do anúncio");
  assert.doesNotMatch(JSON.stringify((await t.call("GET", `/api/listings/${id}`)).data), /Praça central|14999990000/);
});
