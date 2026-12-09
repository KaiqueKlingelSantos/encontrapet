import { audit, currentUser, DAY, isAdmin, requireUser, SESSION_COOKIE, TERMS_VERSION, type Context } from "./context.ts";
import { buildAuthUrl, exchangeCode, readIdToken } from "./google.ts";
import { cookie, HttpError, json, readCookie, readJson } from "./http.ts";
import { base64url, safeReturnPath, signToken, verifyToken } from "./session.ts";

const OAUTH_COOKIE = "ep_oauth";
const SESSION_DAYS = 30;
type Pending = { state: string; nonce: string; verifier: string; returnTo: string };

const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const secure = (context: Context) => context.env.SITE_URL.startsWith("https:");
const redirectUri = (context: Context) => new URL("/auth/callback", context.env.SITE_URL).toString();

function redirect(location: string, cookies: string[]) {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const value of cookies) headers.append("set-cookie", value);
  return new Response(null, { status: 302, headers });
}

export async function login(context: Context) {
  const pending: Pending = { state: random(), nonce: random(), verifier: random(), returnTo: safeReturnPath(context.url.searchParams.get("return_to")) };
  const token = await signToken(pending, context.env.SESSION_SECRET, 600_000, context.now);
  const url = await buildAuthUrl({ clientId: context.env.GOOGLE_CLIENT_ID, redirectUri: redirectUri(context), ...pending });
  return redirect(url, [cookie(OAUTH_COOKIE, token, { maxAge: 600, secure: secure(context), path: "/auth" })]);
}

export async function callback(context: Context) {
  const { env, url, now } = context;
  const clear = cookie(OAUTH_COOKIE, "", { maxAge: 0, secure: secure(context), path: "/auth" });
  const failed = () => redirect(new URL("/?erro=login", env.SITE_URL).toString(), [clear]);
  const pending = await verifyToken<Pending>(readCookie(context.request, OAUTH_COOKIE), env.SESSION_SECRET, now);
  const code = url.searchParams.get("code");
  if (!pending || !code || url.searchParams.get("state") !== pending.state) return failed();
  const idToken = await exchangeCode(context.fetch, { code, verifier: pending.verifier, clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, redirectUri: redirectUri(context) });
  const profile = idToken ? readIdToken(idToken, { clientId: env.GOOGLE_CLIENT_ID, nonce: pending.nonce, now }) : null;
  if (!profile) return failed();
  await env.DB.prepare("INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name")
    .bind(profile.id, profile.email, profile.name, now)
    .run();
  await audit(context, profile.id, "login");
  const row = await env.DB.prepare("SELECT session_version FROM users WHERE id = ?").bind(profile.id).first<{ session_version: number }>();
  const session = await signToken({ sub: profile.id, v: row?.session_version ?? 0 }, env.SESSION_SECRET, SESSION_DAYS * DAY, now);
  return redirect(new URL(pending.returnTo, env.SITE_URL).toString(), [
    clear,
    cookie(SESSION_COOKIE, session, { maxAge: SESSION_DAYS * 86_400, secure: secure(context) }),
  ]);
}

export function endSession(context: Context, response: Response) {
  response.headers.append("set-cookie", cookie(SESSION_COOKIE, "", { maxAge: 0, secure: secure(context) }));
  return response;
}

export async function logout(context: Context) {
  return endSession(context, json({ ok: true }));
}

/** Encerra a sessão em todos os aparelhos (por exemplo, depois de perder o celular). */
export async function logoutAll(context: Context) {
  const user = await requireUser(context);
  await context.env.DB.prepare("UPDATE users SET session_version = session_version + 1 WHERE id = ?").bind(user.id).run();
  await audit(context, user.id, "logout:all");
  return endSession(context, json({ ok: true }));
}

export async function me(context: Context) {
  const user = await currentUser(context);
  return json({
    user: user && { name: user.name, email: user.email, termsAccepted: user.terms_version === TERMS_VERSION },
    admin: isAdmin(context.env, user),
  });
}

export async function acceptTerms(context: Context) {
  const user = await requireUser(context);
  const input = await readJson(context.request);
  if (input.accept !== true || input.adult !== true) throw new HttpError(400, "É preciso ter 18 anos ou mais e aceitar os termos.");
  await context.env.DB.prepare("UPDATE users SET terms_version = ?, terms_accepted_at = ? WHERE id = ?").bind(TERMS_VERSION, context.now, user.id).run();
  await audit(context, user.id, "terms");
  return json({ ok: true });
}
