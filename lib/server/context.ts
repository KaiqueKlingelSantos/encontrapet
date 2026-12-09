import { HttpError, readCookie } from "./http.ts";
import { allow } from "./ratelimit.ts";
import { verifyToken } from "./session.ts";
import type { Env } from "./types.ts";

/** Mude a versão sempre que os termos ou a política de privacidade mudarem de forma relevante. */
export const TERMS_VERSION = "2026-11-30";
export const SESSION_COOKIE = "ep_session";
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export type Deps = { now?: () => number; fetch?: typeof fetch };
export type User = { id: string; email: string; name: string; terms_version: string | null };
export type Context = { request: Request; url: URL; env: Env; now: number; fetch: typeof fetch };

export async function currentUser({ request, env, now }: Context): Promise<User | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const session = await verifyToken<{ sub: string; v?: number }>(token, env.SESSION_SECRET, now);
  if (!session) return null;
  const user = await env.DB.prepare("SELECT id, email, name, terms_version, session_version FROM users WHERE id = ?").bind(session.sub).first<User & { session_version: number }>();
  // Sessões emitidas antes de "sair de todos os aparelhos" deixam de valer.
  if (!user || user.session_version !== (session.v ?? 0)) return null;
  return { id: user.id, email: user.email, name: user.name, terms_version: user.terms_version };
}

export function isAdmin(env: Env, user: User | null): boolean {
  // E-mails não diferenciam maiúsculas: compara os dois lados em minúsculas.
  return Boolean(user) && (env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((email) => email.trim()).includes(user!.email.toLowerCase());
}

export async function requireUser(context: Context): Promise<User> {
  const user = await currentUser(context);
  if (!user) throw new HttpError(401, "Entre na sua conta para continuar.");
  return user;
}

export async function requireMember(context: Context): Promise<User> {
  const user = await requireUser(context);
  if (user.terms_version !== TERMS_VERSION) throw new HttpError(403, "Aceite os termos de uso para continuar.", "terms");
  return user;
}

export async function requireAdmin(context: Context): Promise<User> {
  const user = await requireUser(context);
  if (!isAdmin(context.env, user)) throw new HttpError(403, "Acesso restrito.");
  return user;
}

export function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "desconhecido";
}

export async function limit(context: Context, key: string, max: number, windowMs: number) {
  if (!(await allow(context.env.DB, key, max, windowMs, context.now))) throw new HttpError(429, "Muitas tentativas. Aguarde um pouco e tente de novo.");
}

/** Registro de acesso exigido pelo Marco Civil (data, hora, IP e porta). */
export async function audit({ env, request, now }: Context, userId: string | null, action: string) {
  await env.DB.prepare("INSERT INTO access_logs (user_id, action, ip, port, at) VALUES (?, ?, ?, ?, ?)")
    .bind(userId, action, clientIp(request), request.headers.get("x-client-port"), now)
    .run();
}
