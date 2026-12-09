import * as account from "./account.ts";
import * as adoptions from "./adoptions.ts";
import * as auth from "./auth.ts";
import type { Context, Deps } from "./context.ts";
import { HttpError, json } from "./http.ts";
import * as listings from "./listings.ts";
import * as moderation from "./moderation.ts";
import * as seo from "./seo.ts";
import * as shops from "./shops.ts";
import * as sponsors from "./sponsors.ts";
import type { Env } from "./types.ts";

type Handler = (context: Context, param: string) => Promise<Response>;

const ID = "([A-Za-z0-9.-]+)";
const routes: [string, RegExp, Handler][] = ([
  ["GET", "/auth/login", auth.login],
  ["GET", "/auth/callback", auth.callback],
  ["POST", "/auth/logout", auth.logout],
  ["POST", "/api/account/logout-all", auth.logoutAll],
  ["GET", "/robots.txt", seo.robots],
  ["GET", "/sitemap.xml", seo.sitemap],
  ["GET", "/api/me", auth.me],
  ["POST", "/api/terms", auth.acceptTerms],
  ["GET", "/api/stats", listings.stats],
  ["GET", "/api/listings", listings.list],
  ["POST", "/api/listings", listings.create],
  ["GET", "/api/listings/mine", listings.mine],
  ["GET", `/api/listings/${ID}`, listings.detail],
  ["DELETE", `/api/listings/${ID}`, listings.remove],
  ["POST", `/api/listings/${ID}/resolve`, listings.resolve],
  ["POST", `/api/listings/${ID}/contact`, listings.contact],
  ["POST", `/api/listings/${ID}/sightings`, listings.addSighting],
  ["POST", "/api/photos", listings.uploadPhoto],
  ["GET", `/api/photos/${ID}`, listings.servePhoto],
  ["POST", "/api/match", listings.match],
  ["POST", "/api/reports", moderation.createReport],
  ["GET", `/api/reports/${ID}`, moderation.reportStatus],
  ["POST", `/api/reports/${ID}/contest`, moderation.contest],
  ["GET", "/api/admin/reports", moderation.queue],
  ["POST", `/api/admin/reports/${ID}`, moderation.decide],
  ["GET", "/api/sponsors", sponsors.active],
  ["GET", `/api/sponsors/${ID}/visit`, sponsors.visit],
  ["GET", "/api/admin/sponsors", sponsors.all],
  ["POST", "/api/admin/sponsors", sponsors.create],
  ["POST", `/api/admin/sponsors/${ID}/end`, sponsors.end],
  ["GET", "/api/admin/adoptions", adoptions.queue],
  ["POST", `/api/admin/adoptions/${ID}`, adoptions.review],
  ["GET", "/api/shops", shops.list],
  ["GET", `/api/products/${ID}/visit`, shops.visit],
  ["GET", "/api/admin/products", shops.all],
  ["POST", "/api/admin/products", shops.create],
  ["POST", `/api/admin/products/${ID}/end`, shops.end],
  ["GET", "/api/account/export", account.exportData],
  ["DELETE", "/api/account", account.deleteAccount],
] as [string, string, Handler][]).map(([method, path, handler]) => [method, new RegExp(`^${path}$`), handler]);

export async function handle(request: Request, env: Env, deps: Deps = {}): Promise<Response> {
  const url = new URL(request.url);
  const context: Context = { request, url, env, now: (deps.now ?? Date.now)(), fetch: deps.fetch ?? ((input, init) => fetch(input, init)) };
  try {
    // Proteção contra CSRF: toda escrita precisa partir do próprio site.
    if (request.method !== "GET" && request.headers.get("origin") !== new URL(env.SITE_URL).origin) {
      throw new HttpError(403, "Origem não permitida.");
    }
    for (const [method, pattern, handler] of routes) {
      const found = method === request.method && pattern.exec(url.pathname);
      if (found) return await handler(context, found[1]);
    }
    throw new HttpError(404, "Não encontrado.");
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message, field: error.field }, error.status);
    console.error(error);
    return json({ error: "Algo deu errado. Tente novamente em instantes." }, 500);
  }
}
