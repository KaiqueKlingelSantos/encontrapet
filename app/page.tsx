import Link from "next/link";
import { LoginError } from "../components/login-error";
import { Sponsors } from "../components/sponsors";
import { SITE } from "../lib/site";
import { Recent } from "./recent";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="container">
          <h1>Perdeu ou viu um animal?</h1>
          <p className="lead">Tire uma foto e encontre alertas parecidos em {SITE.city} e região. Grátis.</p>
          <div className="choices">
            <Link className="choice lost" href="/publicar?tipo=lost"><strong>Perdi meu animal</strong><span>Publicar um alerta de desaparecido</span></Link>
            <Link className="choice seen" href="/publicar?tipo=seen"><strong>Vi ou encontrei um</strong><span>Avisar a família com uma foto</span></Link>
            <Link className="choice" href="/procurar"><strong>Buscar por foto</strong><span>Comparar sem precisar publicar</span></Link>
            <Link className="choice" href="/adocao"><strong>Quero adotar</strong><span>Animais para doação gratuita</span></Link>
          </div>
        </div>
      </section>
      <div className="container page">
        <LoginError />
        <Recent />
        <Sponsors />
        <section>
          <h2>Como funciona</h2>
          <ol className="steps">
            <li><strong>Fotografe</strong>Use a câmera do celular ou uma foto da galeria.</li>
            <li><strong>Compare</strong>A inteligência artificial sugere alertas com animais parecidos.</li>
            <li><strong>Converse</strong>Quem entrou na conta fala com o responsável pelo WhatsApp ou envia uma pista.</li>
          </ol>
          <p className="notice">Desconfie de quem pede pagamento adiantado para devolver um animal. <Link href="/denunciar">Denuncie</Link>.</p>
        </section>
      </div>
    </main>
  );
}
