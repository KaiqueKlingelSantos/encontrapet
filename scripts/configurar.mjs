// Assistente de lançamento: pergunta os dados reais e preenche lib/site.ts e wrangler.jsonc.
// Uso: npm run configurar
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { applySite, applyWrangler, validate } from "./configurar-lib.mjs";

const QUESTIONS = [
  ["operatorName", "Nome completo ou razão social de quem opera o site"],
  ["cnpj", "CNPJ"],
  ["operatorAddress", "Endereço para contato (rua, número, bairro, cidade)"],
  ["contactEmail", "E-mail de contato público"],
  ["representative", "Representante legal no Brasil (razão social, CNPJ e contato)"],
  ["domain", "Domínio do site (ex.: encontrapet.com.br)"],
  ["googleClientId", "ID do cliente OAuth do Google (termina em .apps.googleusercontent.com)"],
  ["adminEmails", "E-mails de administração (separados por vírgula)"],
  ["databaseId", "database_id do banco D1 (mostrado por: npx wrangler d1 create encontrapet)"],
];

const rl = createInterface({ input: stdin, terminal: false });
const lines = rl[Symbol.asyncIterator]();
const ask = async (question) => {
  stdout.write(question);
  const { value, done } = await lines.next();
  return done ? "" : value;
};
const answers = {};
console.log("Assistente de lançamento do EncontraPet. Deixe em branco para sair.\n");
for (const [key, label] of QUESTIONS) {
  answers[key] = await ask(`${label}: `);
  if (!answers[key].trim()) { console.log("Nada foi alterado."); rl.close(); process.exit(1); }
}
const { values, errors } = validate(answers);
if (errors.length) {
  console.error(`\nCorrija e rode de novo:\n- ${errors.join("\n- ")}`);
  rl.close();
  process.exit(1);
}
console.log(`\nSite: https://${values.domain}\nCNPJ: ${values.cnpj}\nAdministração: ${values.adminEmails}`);
if ((await ask("Gravar em lib/site.ts e wrangler.jsonc? (s/n) ")).trim().toLowerCase() !== "s") {
  console.log("Nada foi alterado.");
  rl.close();
  process.exit(1);
}
rl.close();
writeFileSync("lib/site.ts", applySite(readFileSync("lib/site.ts", "utf8"), values));
writeFileSync("wrangler.jsonc", applyWrangler(readFileSync("wrangler.jsonc", "utf8"), values));
console.log(`
Pronto. Próximos passos:
  1. No Google Cloud Console, redirecionamento autorizado: https://${values.domain}/auth/callback
  2. npx wrangler secret put GOOGLE_CLIENT_SECRET
  3. npx wrangler secret put SESSION_SECRET   (gere com: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  4. npx wrangler secret put RESEND_API_KEY
  5. npm run db:remote
  6. npm run deploy`);
