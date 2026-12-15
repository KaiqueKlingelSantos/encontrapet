import assert from "node:assert/strict";
import { test } from "node:test";
import { applySite, applyWrangler, validCnpj, validate } from "../scripts/configurar-lib.mjs";

const WRANGLER = `{
  "name": "encontrapet",
  "d1_databases": [
    { "binding": "DB", "database_name": "encontrapet", "database_id": "PREENCHER-id-do-banco", "migrations_dir": "migrations" }
  ],
  "vars": {
    "SITE_URL": "https://PREENCHER-seu-dominio.com.br",
    "GOOGLE_CLIENT_ID": "PREENCHER.apps.googleusercontent.com",
    "ADMIN_EMAILS": "PREENCHER@gmail.com",
    "MAIL_FROM": "EncontraPet <avisos@PREENCHER-seu-dominio.com.br>"
  }
}`;

const SITE_FILE = `export const SITE = {
  operatorName: "PREENCHER: nome completo ou razão social",
  operatorDocument: "PREENCHER: CNPJ",
  operatorAddress: "PREENCHER: endereço para contato",
  contactEmail: "PREENCHER@exemplo.com",
  representative: "PREENCHER: razão social, CNPJ e contato do representante legal",
  city: "Ourinhos",
};`;

const ANSWERS = {
  operatorName: 'Fulano "Pet" Ltda',
  cnpj: "11.222.333/0001-81",
  operatorAddress: "Rua A, 10, Centro, Ourinhos-SP",
  contactEmail: "contato@encontrapet.com.br",
  representative: "Fulano Pet Ltda, CNPJ 11.222.333/0001-81, contato@encontrapet.com.br",
  domain: "https://www.EncontraPet.com.br/",
  googleClientId: "123-abc.apps.googleusercontent.com",
  adminEmails: "Admin@Gmail.com, outro@gmail.com",
  databaseId: "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b",
};

test("CNPJ: aceita válido com ou sem pontuação e recusa dígitos errados", () => {
  assert.ok(validCnpj("11.222.333/0001-81"));
  assert.ok(validCnpj("11222333000181"));
  assert.ok(!validCnpj("11.222.333/0001-80"));
  assert.ok(!validCnpj("11111111111111"));
  assert.ok(!validCnpj("123"));
});

test("validação aponta cada campo inválido e normaliza os válidos", () => {
  const { values, errors } = validate(ANSWERS);
  assert.deepEqual(errors, []);
  assert.equal(values.domain, "www.encontrapet.com.br");
  assert.equal(values.cnpj, "11.222.333/0001-81");
  assert.equal(values.adminEmails, "admin@gmail.com,outro@gmail.com");

  const bad = validate({ ...ANSWERS, cnpj: "1", contactEmail: "x", domain: "localhost", googleClientId: "abc", databaseId: "PREENCHER", operatorName: " " }).errors.join("\n");
  for (const field of ["CNPJ", "E-mail de contato", "Domínio", "Google", "ID do banco", "Nome"]) assert.match(bad, new RegExp(field));
});

test("preenche wrangler.jsonc, liga o domínio e não deixa PREENCHER", () => {
  const out = applyWrangler(WRANGLER, validate(ANSWERS).values);
  assert.doesNotMatch(out, /PREENCHER/);
  assert.match(out, /"SITE_URL": "https:\/\/www\.encontrapet\.com\.br"/);
  assert.match(out, /"MAIL_FROM": "EncontraPet <avisos@www\.encontrapet\.com\.br>"/);
  assert.match(out, /"routes": \[\{ "pattern": "www\.encontrapet\.com\.br", "custom_domain": true \}\]/);
  assert.match(out, /"database_id": "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b"/);
  assert.equal(applyWrangler(out, validate(ANSWERS).values).match(/"routes"/g)?.length, 1, "rodar de novo não duplica");
});

test("preenche lib/site.ts com texto escapado", () => {
  const out = applySite(SITE_FILE, validate(ANSWERS).values);
  assert.doesNotMatch(out, /PREENCHER/);
  assert.match(out, /operatorName: "Fulano \\"Pet\\" Ltda"/);
  assert.match(out, /operatorDocument: "11\.222\.333\/0001-81"/);
});
