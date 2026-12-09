/// <reference types="vite/client" />
// Tipos mínimos do módulo virtual do Cloudflare usado nas páginas renderizadas no servidor.
declare module "cloudflare:workers" {
  export const env: import("../lib/server/types.ts").Env;
}
