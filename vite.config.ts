import vinext from "vinext";
import { defineConfig } from "vite";

export default defineConfig(async () => {
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  const { cloudflare } = await import("@cloudflare/vite-plugin");

  // Banco, fotos, IA e variáveis são lidos de wrangler.jsonc.
  return {
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
        // A IA só roda nos servidores da Cloudflare (exige `wrangler login`). O teste de fumaça do CI desliga isso.
        remoteBindings: process.env.CF_REMOTE_BINDINGS !== "false",
      }),
    ],
  };
});
