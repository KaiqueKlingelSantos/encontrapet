import type { Metadata } from "next";
import Link from "next/link";
import { chatGPTSignInPath, chatGPTSignOutPath, getChatGPTUser } from "../chatgpt-auth";
import { Footer, Header } from "../ui";
import { MyListings } from "./my-listings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Meus anúncios", description: "Acompanhe os alertas publicados no EncontraPet." };

export default async function MyListingsPage() {
  const user = await getChatGPTUser();
  return (
    <main><Header /><section className="dashboard-hero"><div className="container"><span className="kicker">ÁREA DO RESPONSÁVEL</span><h1>Acompanhe cada busca até o desfecho.</h1><p>Veja o alcance dos alertas, responda às pistas e registre o reencontro.</p></div></section>
      <section className="dashboard-shell container">
        {!user ? <div className="signin-card"><span className="signin-art">EP</span><h2>Entre para acompanhar seus anúncios</h2><p>A identificação protege a comunidade e mantém cada alerta ligado à pessoa responsável.</p><Link className="button button-primary" href={chatGPTSignInPath("/meus-anuncios")}>Entrar com ChatGPT</Link></div> : <><div className="profile-bar"><div className="profile-avatar">{user.displayName.charAt(0).toUpperCase()}</div><div><span>Olá,</span><strong>{user.displayName}</strong></div><Link href={chatGPTSignOutPath("/")}>Sair</Link></div><MyListings /></>}
      </section><Footer /></main>
  );
}
