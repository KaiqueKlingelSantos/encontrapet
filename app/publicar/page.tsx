import type { Metadata } from "next";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { Footer, Header } from "../ui";
import { PublishForm } from "./publish-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Publicar alerta", description: "Publique o desaparecimento ou avistamento de um animal." };

export default async function PublishPage() {
  const user = await getChatGPTUser();
  return (
    <main>
      <Header />
      <section className="form-hero"><div className="container"><span className="kicker">NOVO REGISTRO / 03 ETAPAS</span><h1>Transforme o que você sabe em uma pista.</h1><p>Foto, características e último local conhecido. O essencial para a região começar a procurar.</p></div></section>
      <section className="publish-shell container">
        <PublishForm signedIn={Boolean(user)} signInHref={chatGPTSignInPath("/publicar")} defaultContactName={user?.displayName ?? ""} />
        <aside className="publish-aside"><div className="aside-card"><span className="aside-icon">EP / GUIA</span><h2>O que torna uma ficha reconhecível</h2><ul><li>Uma foto recente, sem filtros e com o corpo visível.</li><li>Coleira, manchas, cicatrizes e comportamento.</li><li>O ponto de referência — sem expor seu endereço.</li><li>O encerramento do alerta quando houver reencontro.</li></ul></div><div className="privacy-card"><span>01</span><div><strong>Contato com responsabilidade</strong><p>Os dados servem apenas para aproximar pistas relevantes do responsável.</p></div></div></aside>
      </section>
      <Footer />
    </main>
  );
}
