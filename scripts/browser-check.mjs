// Abre as páginas no Chromium e falha se houver erro de JavaScript ou bloqueio da Content-Security-Policy.
// Uso (com o site rodando): node scripts/browser-check.mjs http://localhost:4173
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:4173";
const pages = ["/", "/animais", "/adocao", "/lojas", "/publicar", "/procurar", "/denunciar", "/meus-anuncios", "/anuncie", "/privacidade", "/termos", "/termo-adocao"];
// Respostas esperadas sem login (ex.: 401 de /api/listings/mine) aparecem no console como "Failed to load resource".
const expected = /Failed to load resource: the server responded with a status of 401/;

const browser = await chromium.launch();
const page = await browser.newPage();
const problems = [];
page.on("pageerror", (error) => problems.push(`erro de JavaScript: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error" && !expected.test(message.text())) problems.push(`console: ${message.text()}`);
});
let hydrated = 0;
for (const path of pages) {
  const before = problems.length;
  const response = await page.goto(base + path, { waitUntil: "networkidle" });
  if (!response || response.status() !== 200) problems.push(`${path} respondeu ${response?.status()}`);
  if (await page.evaluate(() => Boolean(document.querySelector("main")))) hydrated++;
  for (const problem of problems.slice(before)) console.log(`FALHOU ${path}: ${problem}`);
  if (problems.length === before) console.log(`ok     ${path}`);
}
await browser.close();
if (hydrated !== pages.length) problems.push(`só ${hydrated} de ${pages.length} páginas tinham conteúdo principal`);
if (problems.length) { console.error(`${problems.length} problema(s) no navegador.`); process.exit(1); }
