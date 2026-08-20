import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "EncontraPet", template: "%s | EncontraPet" },
  description: "Plataforma colaborativa para encontrar animais perdidos e compartilhar avistamentos em Ourinhos e região.",
  icons: { icon: "/logo-encontrapet.png", shortcut: "/logo-encontrapet.png", apple: "/logo-encontrapet.png" },
  openGraph: { title: "EncontraPet — Um bairro inteiro procurando junto", description: "Alertas locais para quem perdeu, encontrou ou avistou um animal em Ourinhos e região.", type: "website", locale: "pt_BR", images: [{ url: "https://encontrapet.cheeky-otter-6478.chatgpt.site/og.png", width: 1200, height: 630, alt: "EncontraPet — cachorro e gato em pôster editorial" }] },
  twitter: { card: "summary_large_image", title: "EncontraPet — Um bairro inteiro procurando junto", description: "Alertas locais para encontrar animais perdidos em Ourinhos e região.", images: ["https://encontrapet.cheeky-otter-6478.chatgpt.site/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
