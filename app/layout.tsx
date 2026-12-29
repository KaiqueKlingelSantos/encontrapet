import type { Metadata, Viewport } from "next";
import { env } from "cloudflare:workers";
import { Footer, Header } from "../components/ui";
import "./globals.css";

const title = "EncontraPet — reencontre animais em Ourinhos e região";
const description = "Publique um alerta, tire uma foto e veja animais parecidos com a ajuda de inteligência artificial.";

export function generateMetadata(): Metadata {
  const base = new URL((env as unknown as { SITE_URL?: string }).SITE_URL || "http://localhost:5173");
  return {
    metadataBase: base,
    title: { default: title, template: "%s | EncontraPet" },
    description,
    icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icon-192.png", type: "image/png" }], apple: "/apple-touch-icon.png" },
    manifest: "/manifest.webmanifest",
    openGraph: { title, description, type: "website", locale: "pt_BR", images: [new URL("/og.png", base).toString()] },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f5b51" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Análise de visitas da Cloudflare: sem cookies, ativada só quando CF_BEACON_TOKEN estiver configurado.
  const beacon = (env as unknown as { CF_BEACON_TOKEN?: string }).CF_BEACON_TOKEN;
  return (
    <html lang="pt-BR">
      <body>
        <Header />{children}<Footer />
        {beacon && <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: beacon })} />}
      </body>
    </html>
  );
}
