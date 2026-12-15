// Funções puras do assistente de configuração (testadas em tests/configurar.test.ts).

const digits = (value) => String(value ?? "").replace(/\D/g, "");

/** Confere os dois dígitos verificadores do CNPJ. */
export function validCnpj(value) {
  const cnpj = digits(value);
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
  const check = (length) => {
    const weights = length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((total, weight, index) => total + Number(cnpj[index]) * weight, 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === Number(cnpj[12]) && check(13) === Number(cnpj[13]);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOMAIN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Normaliza as respostas e lista o que estiver inválido. */
export function validate(answers) {
  const errors = [];
  const text = (key, label) => {
    const value = String(answers[key] ?? "").trim();
    if (!value || /PREENCHER/i.test(value)) errors.push(`${label}: obrigatório.`);
    return value;
  };
  const values = {
    operatorName: text("operatorName", "Nome ou razão social"),
    operatorAddress: text("operatorAddress", "Endereço"),
    representative: text("representative", "Representante legal"),
    contactEmail: String(answers.contactEmail ?? "").trim().toLowerCase(),
    cnpj: digits(answers.cnpj).replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5"),
    domain: String(answers.domain ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""),
    googleClientId: String(answers.googleClientId ?? "").trim(),
    adminEmails: String(answers.adminEmails ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean).join(","),
    databaseId: String(answers.databaseId ?? "").trim().toLowerCase(),
  };
  if (!validCnpj(values.cnpj)) errors.push("CNPJ: inválido (confira os dígitos).");
  if (!EMAIL.test(values.contactEmail)) errors.push("E-mail de contato: inválido.");
  if (!DOMAIN.test(values.domain)) errors.push("Domínio: use só o endereço, ex.: encontrapet.com.br.");
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(values.googleClientId)) errors.push("ID do cliente Google: deve terminar em .apps.googleusercontent.com.");
  if (!values.adminEmails || !values.adminEmails.split(",").every((email) => EMAIL.test(email))) errors.push("E-mails de administração: inválidos.");
  if (!UUID.test(values.databaseId)) errors.push("ID do banco D1: copie o database_id que o comando wrangler d1 create mostrou.");
  return { values, errors };
}

const quote = (value) => JSON.stringify(value);

function replaceLine(source, pattern, replacement) {
  if (!pattern.test(source)) throw new Error(`Trecho não encontrado: ${pattern}`);
  return source.replace(pattern, replacement);
}

export function applyWrangler(source, values) {
  let out = source;
  out = replaceLine(out, /"database_id": "[^"]*"/, `"database_id": ${quote(values.databaseId)}`);
  out = replaceLine(out, /"SITE_URL": "[^"]*"/, `"SITE_URL": ${quote(`https://${values.domain}`)}`);
  out = replaceLine(out, /"GOOGLE_CLIENT_ID": "[^"]*"/, `"GOOGLE_CLIENT_ID": ${quote(values.googleClientId)}`);
  out = replaceLine(out, /"ADMIN_EMAILS": "[^"]*"/, `"ADMIN_EMAILS": ${quote(values.adminEmails)}`);
  out = replaceLine(out, /"MAIL_FROM": "[^"]*"/, `"MAIL_FROM": ${quote(`EncontraPet <avisos@${values.domain}>`)}`);
  const route = `"routes": [{ "pattern": ${quote(values.domain)}, "custom_domain": true }],`;
  out = /"routes": \[[^\]]*\],/.test(out)
    ? out.replace(/"routes": \[[^\]]*\],/, route)
    : replaceLine(out, /(\n(\s*)"d1_databases")/, `\n$2// Liga o site ao domínio (a Cloudflare cria o DNS e o certificado).\n$2${route}$1`);
  return out;
}

export function applySite(source, values) {
  let out = source;
  for (const [key, value] of [
    ["operatorName", values.operatorName],
    ["operatorDocument", values.cnpj],
    ["operatorAddress", values.operatorAddress],
    ["contactEmail", values.contactEmail],
    ["representative", values.representative],
  ]) {
    out = replaceLine(out, new RegExp(`${key}: "(?:[^"\\\\]|\\\\.)*"`), `${key}: ${quote(value)}`);
  }
  return out;
}
