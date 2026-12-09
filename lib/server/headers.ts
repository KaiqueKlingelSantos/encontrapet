/**
 * Cabeçalhos de segurança de todas as respostas.
 * A Content-Security-Policy só vale no site compilado com endereço https: no modo de desenvolvimento
 * (inclusive no Codespaces, que usa https) o React precisa de eval() para depuração.
 * 'unsafe-inline' em scripts é necessário para os dados de hidratação que o React escreve na página;
 * a política ainda bloqueia scripts, frames e envios de formulário para outros sites.
 */
export function securityHeaders(siteUrl: string, dev = false): Record<string, string> {
  const headers: Record<string, string> = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(self), microphone=(), geolocation=()",
    "strict-transport-security": "max-age=31536000",
  };
  if (siteUrl.startsWith("https:") && !dev) {
    headers["content-security-policy"] = [
      "default-src 'self'",
      // Análise de visitas da Cloudflare (sem cookies), opcional.
      "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self' blob:",
      "connect-src 'self' https://cloudflareinsights.com",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      // O login sai do site para o Google.
      "form-action 'self' https://accounts.google.com",
    ].join("; ");
  }
  return headers;
}
