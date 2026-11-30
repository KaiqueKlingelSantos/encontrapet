import { base64url, fromBase64url } from "./session.ts";

export type GoogleUser = { id: string; email: string; name: string };

export async function buildAuthUrl(input: { clientId: string; redirectUri: string; state: string; nonce: string; verifier: string }): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.verifier));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: input.state,
    nonce: input.nonce,
    code_challenge: base64url(new Uint8Array(digest)),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

/**
 * Lê o ID token recebido DIRETAMENTE do endpoint de token do Google por HTTPS.
 * Nesse fluxo o canal TLS autentica o emissor; nunca use com token vindo do navegador.
 */
export function readIdToken(token: string, expected: { clientId: string; nonce: string; now: number }): GoogleUser | null {
  try {
    const claims = JSON.parse(new TextDecoder().decode(fromBase64url(token.split(".")[1])));
    const valid =
      ["https://accounts.google.com", "accounts.google.com"].includes(claims.iss) &&
      claims.aud === expected.clientId &&
      claims.exp * 1000 > expected.now &&
      claims.nonce === expected.nonce &&
      claims.email_verified === true &&
      Boolean(claims.sub) && Boolean(claims.email);
    if (!valid) return null;
    const email = String(claims.email).toLowerCase();
    return { id: String(claims.sub), email, name: String(claims.name || email) };
  } catch {
    return null;
  }
}

export async function exchangeCode(
  fetcher: typeof fetch,
  input: { code: string; verifier: string; clientId: string; clientSecret: string; redirectUri: string },
): Promise<string | null> {
  const response = await fetcher("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: input.code,
      code_verifier: input.verifier,
      client_id: input.clientId,
      client_secret: input.clientSecret,
      redirect_uri: input.redirectUri,
    }).toString(),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { id_token?: string };
  return data.id_token ?? null;
}
