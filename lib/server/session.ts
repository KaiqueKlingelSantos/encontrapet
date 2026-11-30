const encoder = new TextEncoder();

export function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function fromBase64url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function hmacKey(secret: string) {
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET precisa ter pelo menos 32 caracteres.");
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signToken(payload: object, secret: string, ttlMs: number, now: number): Promise<string> {
  const body = base64url(encoder.encode(JSON.stringify({ ...payload, exp: now + ttlMs })));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${base64url(new Uint8Array(signature))}`;
}

export async function verifyToken<T>(token: string, secret: string, now: number): Promise<(T & { exp: number }) | null> {
  const key = await hmacKey(secret);
  try {
    const [body, signature] = token.split(".");
    if (!body || !signature) return null;
    if (!(await crypto.subtle.verify("HMAC", key, fromBase64url(signature), encoder.encode(body)))) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64url(body)));
    return payload.exp > now ? payload : null;
  } catch {
    return null;
  }
}

/** Aceita apenas caminhos internos, para o login não redirecionar a outro site. */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  const url = new URL(value, "https://app.local");
  if (url.origin !== "https://app.local" || url.pathname.startsWith("/auth/")) return "/";
  return `${url.pathname}${url.search}`;
}
