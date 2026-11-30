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
    icons: { icon: "/logo-encontrapet.png", apple: "/logo-encontrapet.png" },
    openGraph: { title, description, type: "website", locale: "pt_BR", images: [new URL("/og.png", base).toString()] },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body><Header />{children}<Footer /></body>
    </html>
  );
}
