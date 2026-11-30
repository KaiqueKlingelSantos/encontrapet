import handler from "vinext/server/app-router-entry";
import { purge } from "../lib/server/maintenance";
import { handle } from "../lib/server/router";
import type { Env } from "../lib/server/types";

/** Ligações extras que só o Worker usa: arquivos estáticos da compilação. */
type WorkerEnv = Env & { ASSETS: { fetch(request: Request): Promise<Response> } };

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(self), microphone=(), geolocation=()",
  "strict-transport-security": "max-age=31536000",
};

const worker = {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    const api = pathname.startsWith("/api/") || pathname.startsWith("/auth/");
    const response = api ? await handle(request, env) : await handler.fetch(request, env, ctx);
    const secured = new Response(response.body, response);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) secured.headers.set(name, value);
    return secured;
  },
  // Cron diário: prazos de guarda e fotos pendentes de análise.
  async scheduled(_event: unknown, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(purge(env, Date.now()));
  },
};

export default worker;
