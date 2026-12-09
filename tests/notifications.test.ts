import assert from "node:assert/strict";
import { test } from "node:test";
import { app } from "./helpers.ts";

const MAIL = { RESEND_API_KEY: "re_teste", MAIL_FROM: "EncontraPet <avisos@encontrapet.test>" };
const REPORT = { reporterName: "Bia", reporterEmail: "bia@example.com", reason: "golpe", details: "Pediu PIX adiantado" };

async function reported() {
  const t = app(MAIL);
  await t.user("dono");
  const { id } = await t.publish("dono");
  const created = await t.call("POST", "/api/reports", { body: { listingId: id, ...REPORT } });
  assert.equal(created.status, 201);
  return { ...t, id, protocol: created.data.protocol as string };
}

test("denúncia: confirma o recebimento ao denunciante e avisa a moderação (Decreto 8.771/2016, art. 16-E)", async () => {
  const { outbox, protocol } = await reported();
  const receipt = outbox.find((mail) => mail.to.includes("bia@example.com"));
  assert.ok(receipt, "denunciante deve receber confirmação");
  assert.match(receipt.text, new RegExp(protocol));
  assert.match(receipt.text, new RegExp(`https://encontrapet.test/denunciar\\?protocolo=${protocol}`));
  const alert = outbox.find((mail) => mail.to.includes("admin@example.com"));
  assert.ok(alert, "moderação deve ser avisada");
  assert.doesNotMatch(alert.text, /bia@example.com/, "aviso interno não precisa expor o e-mail do denunciante");
});

test("decisão: comunica denunciante e autor, com o fundamento", async () => {
  const t = await reported();
  t.outbox.length = 0;
  await t.user("admin", "admin@example.com");
  const ok = await t.call("POST", `/api/admin/reports/${t.protocol}`, { as: "admin", body: { action: "remove", note: "Pedido de dinheiro" } });
  assert.equal(ok.status, 200);
  const toReporter = t.outbox.find((mail) => mail.to.includes("bia@example.com"));
  const toOwner = t.outbox.find((mail) => mail.to.includes("dono@example.com"));
  assert.ok(toReporter && toOwner);
  for (const mail of [toReporter, toOwner]) assert.match(mail.text, /Pedido de dinheiro/);
  assert.match(toOwner.text, /contest/i, "autor deve saber que pode contestar");
  assert.doesNotMatch(toOwner.text, /bia@example.com|Bia/, "autor não recebe a identidade do denunciante");
});

test("contestação avisa a moderação", async () => {
  const t = await reported();
  await t.user("admin", "admin@example.com");
  await t.call("POST", `/api/admin/reports/${t.protocol}`, { as: "admin", body: { action: "keep", note: "Sem indícios" } });
  t.outbox.length = 0;
  assert.equal((await t.call("POST", `/api/reports/${t.protocol}/contest`, { body: { text: "Tenho prints" } })).status, 200);
  assert.ok(t.outbox.some((mail) => mail.to.includes("admin@example.com")));
});

test("adoção: moderação é avisada e o autor recebe a decisão", async () => {
  const t = app(MAIL);
  await t.user("ong");
  await t.user("admin", "admin@example.com");
  const { id } = await t.publish("ong", { status: "adoption", age: "2 a 6 meses", neutered: "Não", vaccinated: "Parcialmente", donation: true, eventDate: "", reference: "" });
  assert.ok(t.outbox.some((mail) => mail.to.includes("admin@example.com")));
  t.outbox.length = 0;
  assert.equal((await t.call("POST", `/api/admin/adoptions/${id}`, { as: "admin", body: { action: "reject", note: "Foto sem o animal" } })).status, 200);
  const toOwner = t.outbox.find((mail) => mail.to.includes("ong@example.com"));
  assert.ok(toOwner);
  assert.match(toOwner.text, /Foto sem o animal/);
});

test("sem provedor configurado nada é enviado e o fluxo continua", async () => {
  const t = app();
  await t.user("dono");
  const { id } = await t.publish("dono");
  assert.equal((await t.call("POST", "/api/reports", { body: { listingId: id, ...REPORT } })).status, 201);
  assert.equal(t.outbox.length, 0);
});

test("falha do provedor de e-mail não impede a denúncia", async () => {
  const t = app(MAIL, 500);
  await t.user("dono");
  const { id } = await t.publish("dono");
  const created = await t.call("POST", "/api/reports", { body: { listingId: id, ...REPORT } });
  assert.equal(created.status, 201);
  assert.ok(created.data.protocol);
});
