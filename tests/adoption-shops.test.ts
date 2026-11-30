import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { purge } from "../lib/server/maintenance.ts";
import { app, DAY, jpeg } from "./helpers.ts";

const ADOPTION = { status: "adoption", name: "Mel", age: "2 a 6 meses", neutered: "Não", vaccinated: "Parcialmente", donation: true, eventDate: "", reference: "" };

async function setup() {
  const context = app();
  await context.user("ana"); await context.user("bia"); await context.user("admin");
  return context;
}

test("migração mantém os alertas já cadastrados", () => {
  const db = new DatabaseSync(":memory:");
  const sql = (name: string) => readFileSync(new URL(`../migrations/${name}`, import.meta.url), "utf8");
  db.exec(sql("0001_init.sql"));
  db.exec("INSERT INTO listings VALUES ('a1','ana','lost','active','Thor','Cachorro','x','Médio','Macho','x','x','x','2026-11-29','x','x','14999998888','k.jpg',1)");
  db.exec(sql("0002_adocao_lojas.sql"));
  assert.equal((db.prepare("SELECT name, age FROM listings").get() as { name: string }).name, "Thor");
});

test("adoção nova fica em análise e não é pública", async () => {
  const { call, publish } = await setup();
  const { id, photoKey } = await publish("ana", ADOPTION);
  assert.equal((await call("GET", "/api/listings?status=adoption")).data.listings.length, 0);
  assert.equal((await call("GET", `/api/listings/${id}`)).status, 404);
  assert.equal((await call("GET", `/api/photos/${photoKey}`)).status, 404);
  assert.equal((await call("GET", "/api/listings/mine", { as: "ana" })).data.listings[0].state, "pending");
});

test("adoção exige confirmação de doação gratuita e ficha de saúde", async () => {
  const { call, user } = app();
  await user("ana");
  const photo = await call("POST", "/api/photos", { as: "ana", raw: jpeg() });
  const body = { ...ADOPTION, species: "Gato", color: "preto", size: "Pequeno", gender: "Fêmea", neighborhood: "Centro", city: "Ourinhos", description: "dócil", contactName: "Ana", contactPhone: "14999998888", photoKey: photo.data.key };
  for (const [field, value] of [["donation", false], ["age", ""], ["neutered", "talvez"], ["vaccinated", ""]] as const) {
    const response = await call("POST", "/api/listings", { as: "ana", body: { ...body, [field]: value } });
    assert.equal(response.status, 400, field);
    assert.equal(response.data.field, field);
  }
  assert.equal((await call("POST", "/api/listings", { as: "ana", body })).status, 201);
});

test("só a administração aprova; recusa exige motivo e é informada ao autor", async () => {
  const { call, publish } = await setup();
  const first = await publish("ana", ADOPTION);
  const second = await publish("ana", { ...ADOPTION, name: "Bob" });
  assert.equal((await call("GET", "/api/admin/adoptions", { as: "bia" })).status, 403);
  assert.equal((await call("POST", `/api/admin/adoptions/${first.id}`, { as: "ana", body: { action: "approve" } })).status, 403);
  const queue = await call("GET", "/api/admin/adoptions", { as: "admin" });
  assert.equal(queue.data.adoptions.length, 2);
  assert.equal(queue.data.adoptions[0].ownerEmail, "ana@example.com");
  assert.equal((await call("POST", `/api/admin/adoptions/${second.id}`, { as: "admin", body: { action: "reject" } })).status, 400);
  assert.equal((await call("POST", `/api/admin/adoptions/${second.id}`, { as: "admin", body: { action: "reject", note: "Sem foto nítida" } })).status, 200);
  assert.equal((await call("POST", `/api/admin/adoptions/${first.id}`, { as: "admin", body: { action: "approve" } })).status, 200);
  const list = await call("GET", "/api/listings?status=adoption");
  assert.deepEqual(list.data.listings.map((item: any) => [item.name, item.age, item.neutered, item.vaccinated]), [["Mel", "2 a 6 meses", "Não", "Parcialmente"]]);
  const mine = (await call("GET", "/api/listings/mine", { as: "ana" })).data.listings;
  const rejected = mine.find((item: any) => item.id === second.id);
  assert.deepEqual([rejected.state, rejected.reviewNote], ["rejected", "Sem foto nítida"]);
  assert.doesNotMatch(JSON.stringify(list.data), /Sem foto|99999|reviewNote/);
});

test("adoção fica separada dos perdidos: lista, números, pistas, contato e busca por foto", async () => {
  const { call, publish } = await setup();
  const { id } = await publish("ana", ADOPTION);
  await call("POST", `/api/admin/adoptions/${id}`, { as: "admin", body: { action: "approve" } });
  assert.equal((await call("GET", "/api/listings")).data.listings.length, 0);
  assert.deepEqual((await call("GET", "/api/stats")).data, { active: 0, reunited: 0 });
  assert.equal((await call("POST", `/api/listings/${id}/sightings`, { as: "bia", body: { place: "x", message: "y" } })).status, 400);
  const contact = await call("POST", `/api/listings/${id}/contact`, { as: "bia" });
  assert.match(decodeURIComponent(contact.data.whatsapp), /adotar Mel/);
  assert.equal((await call("POST", "/api/match?looking=adoption&species=Cachorro", { raw: jpeg() })).status, 400);
  assert.equal((await call("POST", "/api/match?looking=lost&species=Cachorro", { raw: jpeg() })).data.matches.length, 0);
  assert.equal((await call("POST", `/api/listings/${id}/resolve`, { as: "ana" })).status, 200);
  assert.deepEqual((await call("GET", "/api/stats")).data, { active: 0, reunited: 0 });
});

const STORE = { name: "Pet Loja", tagline: "Tudo para o seu pet", url: "https://loja.example.com", advertiserDocument: "12.345.678/0001-90", advertiserContact: "loja@example.com", days: 30, whatsapp: "(14) 98888-7777", address: "Rua A, 10, Centro, Ourinhos" };

async function shop(context: Awaited<ReturnType<typeof setup>>, changes: Record<string, unknown> = {}) {
  const sponsor = await context.call("POST", "/api/admin/sponsors", { as: "admin", body: { ...STORE, ...changes } });
  assert.equal(sponsor.status, 201, JSON.stringify(sponsor.data));
  return sponsor.data.id as string;
}

async function product(context: Awaited<ReturnType<typeof setup>>, sponsorId: string, changes: Record<string, unknown> = {}) {
  const photo = await context.call("POST", "/api/photos", { as: "admin", raw: jpeg(7) });
  const body = { sponsorId, name: "Bolinha", description: "Brinquedo de borracha", price: "19,90", photoKey: photo.data.key, ...changes };
  const response = await context.call("POST", "/api/admin/products", { as: "admin", body });
  return { response, id: response.data.id as string, photoKey: photo.data.key as string };
}

test("produto só é cadastrado pela administração, para loja com CNPJ, WhatsApp e endereço", async () => {
  const context = await setup();
  const complete = await shop(context);
  assert.equal((await context.call("POST", "/api/admin/products", { as: "ana", body: {} })).status, 403);
  for (const changes of [{ advertiserDocument: "123.456.789-01" }, { whatsapp: "" }, { address: "" }]) {
    assert.equal((await product(context, await shop(context, changes))).response.status, 400, JSON.stringify(changes));
  }
  for (const price of ["", "0", "abc", "-5", "1.000.000,00"]) {
    assert.equal((await product(context, complete, { price })).response.data.field, "price", price);
  }
  assert.equal((await product(context, complete)).response.status, 201);
});

test("vitrine mostra a loja identificada, o preço e leva ao WhatsApp dela contando cliques", async () => {
  const context = await setup();
  const { id, photoKey } = await product(context, await shop(context), { price: "1.234,50" });
  const { data } = await context.call("GET", "/api/shops");
  assert.deepEqual([data.shops[0].name, data.shops[0].document, data.shops[0].address], ["Pet Loja", "12.345.678/0001-90", STORE.address]);
  assert.equal(data.shops[0].products[0].priceCents, 123450);
  assert.doesNotMatch(JSON.stringify(data), /loja@example|98888/);
  assert.equal((await context.call("GET", `/api/photos/${photoKey}`)).status, 200);
  const visit = await context.call("GET", `/api/products/${id}/visit`);
  assert.equal(visit.status, 302);
  assert.match(visit.headers.get("location")!, /^https:\/\/wa\.me\/5514988887777\?text=.*Bolinha/);
  assert.equal((await context.call("GET", "/api/admin/products", { as: "admin" })).data.products[0].clicks, 1);
});

test("produto sai da vitrine quando retirado ou ao fim do patrocínio, e fica guardado por 1 ano", async () => {
  const context = await setup();
  const { call, env, advance, time } = context;
  const sponsorId = await shop(context);
  const first = await product(context, sponsorId);
  const second = await product(context, sponsorId, { name: "Coleira" });
  assert.equal((await call("POST", `/api/admin/products/${first.id}/end`, { as: "admin" })).status, 200);
  assert.deepEqual((await call("GET", "/api/shops")).data.shops[0].products.map((item: any) => item.name), ["Coleira"]);
  assert.equal((await call("GET", `/api/photos/${first.photoKey}`)).status, 404);
  assert.equal((await call("GET", `/api/products/${first.id}/visit`)).status, 404);
  advance(31 * DAY);
  assert.deepEqual((await call("GET", "/api/shops")).data.shops, []);
  assert.equal((await call("GET", `/api/products/${second.id}/visit`)).status, 404);
  await purge(env, time() + 300 * DAY);
  assert.equal(env.files.has(first.photoKey) && env.files.has(second.photoKey), true);
  await purge(env, time() + 400 * DAY);
  assert.equal(env.files.has(first.photoKey) || env.files.has(second.photoKey), false);
});

test("foto de produto não vira alerta, nem a de alerta vira produto", async () => {
  const context = await setup();
  const sponsorId = await shop(context);
  const { photoKey } = await product(context, sponsorId);
  const body = { status: "seen", species: "Cachorro", color: "x", size: "Médio", gender: "Macho", neighborhood: "x", city: "x", reference: "x", eventDate: "2026-11-29", description: "x", contactName: "x", contactPhone: "14999998888", photoKey };
  assert.equal((await context.call("POST", "/api/listings", { as: "admin", body })).status, 400);
  const alert = await context.publish("admin");
  assert.equal((await product(context, sponsorId, { photoKey: alert.photoKey })).response.data.field, "photoKey");
});

test("excluir a conta de quem cadastrou não apaga a foto de um produto anunciado", async () => {
  const context = await setup();
  const { photoKey } = await product(context, await shop(context));
  assert.equal((await context.call("DELETE", "/api/account", { as: "admin" })).status, 200);
  assert.equal(context.env.files.has(photoKey), true);
  assert.equal((await context.call("GET", `/api/photos/${photoKey}`)).status, 200);
});

test("produto pode ser denunciado, removido e restaurado após contestação", async () => {
  const context = await setup();
  const { call } = context;
  const { id } = await product(context, await shop(context));
  const report = await call("POST", "/api/reports", { body: { listingId: id, reporterName: "Caio", reporterEmail: "caio@example.com", reason: "falso", details: "Preço enganoso" } });
  assert.equal(report.status, 201, JSON.stringify(report.data));
  const { protocol } = report.data;
  assert.equal((await call("GET", "/api/admin/reports", { as: "admin" })).data.reports[0].listingName, "Bolinha");
  await call("POST", `/api/admin/reports/${protocol}`, { as: "admin", body: { action: "remove", note: "Preço errado" } });
  assert.deepEqual((await call("GET", "/api/shops")).data.shops, []);
  await call("POST", `/api/reports/${protocol}/contest`, { body: { text: "Preço corrigido na loja" } });
  await call("POST", `/api/admin/reports/${protocol}`, { as: "admin", body: { action: "keep", note: "Comprovado" } });
  assert.equal((await call("GET", "/api/shops")).data.shops.length, 1);
});
