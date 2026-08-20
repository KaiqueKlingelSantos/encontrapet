import type { Metadata } from "next";
import "./globals.css";

const publicOrigin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:5173";
const socialImage = new URL("/og.png", publicOrigin).toString();

export const metadata: Metadata = {
  metadataBase: new URL(publicOrigin),
  title: { default: "EncontraPet", template: "%s | EncontraPet" },
  description: "Plataforma colaborativa para encontrar animais perdidos e compartilhar avistamentos em Ourinhos e região.",
  icons: { icon: "/logo-encontrapet.png", shortcut: "/logo-encontrapet.png", apple: "/logo-encontrapet.png" },
  openGraph: { title: "EncontraPet — Um bairro inteiro procurando junto", description: "Alertas locais para quem perdeu, encontrou ou avistou um animal em Ourinhos e região.", type: "website", locale: "pt_BR", images: [{ url: socialImage, width: 1200, height: 630, alt: "EncontraPet — cachorro e gato em pôster editorial" }] },
  twitter: { card: "summary_large_image", title: "EncontraPet — Um bairro inteiro procurando junto", description: "Alertas locais para encontrar animais perdidos em Ourinhos e região.", images: [socialImage] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
