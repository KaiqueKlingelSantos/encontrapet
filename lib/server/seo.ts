import type { Context } from "./context.ts";

const PUBLIC_PAGES = ["/", "/animais", "/adocao", "/lojas", "/procurar", "/publicar", "/anuncie", "/denunciar", "/termos", "/privacidade", "/termo-adocao"];

export function robots({ env }: Context) {
  const text = [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /api/",
    "Disallow: /auth/",
    "Disallow: /meus-anuncios",
    "",
    `Sitemap: ${new URL("/sitemap.xml", env.SITE_URL)}`,
    "",
  ].join("\n");
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
}

const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Páginas públicas e anúncios ativos (encerrados, removidos e adoções em análise ficam fora). */
export async function sitemap({ env }: Context) {
  const { results } = await env.DB.prepare("SELECT id, created_at FROM listings WHERE state = 'active' ORDER BY created_at DESC LIMIT 5000").all<{ id: string; created_at: number }>();
  const url = (path: string, lastmod?: number) =>
    `  <url><loc>${escape(new URL(path, env.SITE_URL).toString())}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`;
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PUBLIC_PAGES.map((path) => url(path)),
    ...results.map((row) => url(`/animais/${row.id}`, row.created_at)),
    "</urlset>",
    "",
  ].join("\n");
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
