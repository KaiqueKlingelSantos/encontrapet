// Impede publicar o site com dados obrigatórios em branco.
import { readFileSync } from "node:fs";

const pending = ["lib/site.ts", "wrangler.jsonc"].flatMap((file) =>
  readFileSync(file, "utf8").split("\n").flatMap((line, index) => (line.includes("PREENCHER") ? [`${file}:${index + 1}  ${line.trim()}`] : [])),
);
if (pending.length) {
  console.error(`Preencha antes de publicar (veja docs/PUBLICAR.md):\n${pending.join("\n")}`);
  process.exit(1);
}
