import Link from "next/link";
import { Header, PetCard, Footer } from "./ui";
import { featuredPets } from "../lib/pets";

export default function Home() {
  return (
    <main>
      <Header />

      <section className="hero-shell">
        <div className="hero-grid container">
          <div className="hero-copy">
            <div className="hero-code"><span>EP — 001</span><span>PLATAFORMA COMUNITÁRIA</span></div>
            <p className="eyebrow">OURINHOS E REGIÃO</p>
            <h1>Um bairro inteiro procurando junto.</h1>
            <p className="hero-lead">Alertas locais para quem perdeu, encontrou ou avistou um animal. Informação objetiva, alcance rápido e contato direto.</p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/animais">VER ALERTAS <span>↗</span></Link>
              <Link className="button button-secondary" href="/publicar">PUBLICAR AGORA</Link>
            </div>
            <div className="hero-note"><span className="live-dot" /><span><strong>12 alertas ativos</strong> em um raio de 5 km</span></div>
          </div>

          <div className="hero-visual">
            <div className="hero-photo-frame">
              <img src="https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?auto=format&fit=crop&w=1400&q=88" alt="Cachorro caramelo correndo ao ar livre" />
              <span className="photo-credit">FOTO DEMONSTRATIVA / UNSPLASH</span>
              <span className="hero-alert-ribbon">DESAPARECIDO</span>
            </div>
            <div className="hero-dossier">
              <span>ALERTA #0187</span>
              <strong>THOR</strong>
              <p>VILA MARGARIDA<br />ÚLTIMO SINAL — 10:42</p>
              <Link href="/animais/thor">ABRIR FICHA →</Link>
            </div>
            <div className="hero-coordinates">22°58′28″ S<br />49°52′15″ W</div>
          </div>
        </div>
        <div className="signal-ticker"><div className="container"><span>387 ALERTAS PUBLICADOS</span><span>142 REENCONTROS</span><span>76 BAIRROS CONECTADOS</span><span>1.248 PESSOAS NA REDE</span></div></div>
      </section>

      <section className="section alerts-section container" id="alertas">
        <div className="section-heading editorial-heading">
          <div><span className="section-number">01</span><span className="kicker">PAINEL DE ALERTAS</span><h2>Procure pelos detalhes.<br /><em>Eles fazem diferença.</em></h2></div>
          <div className="heading-side"><p>Atualizações organizadas por proximidade e horário. Toque em um animal para abrir a ficha completa.</p><Link className="text-link" href="/animais">EXPLORAR TODOS ↗</Link></div>
        </div>
        <div className="pet-grid editorial-pet-grid">
          {featuredPets.map((pet, index) => <PetCard key={pet.id} pet={pet} featured={index === 0} />)}
        </div>
      </section>

      <section className="section how-section" id="como-funciona">
        <div className="container how-editorial">
          <div className="how-intro"><span className="section-number">02</span><span className="kicker">COMO A REDE FUNCIONA</span><h2>Três ações.<br />Uma pista certa.</h2><p>O EncontraPet organiza a mobilização sem criar obstáculos entre quem viu e quem procura.</p></div>
          <div className="steps-list">
            <article><span>01</span><div><h3>Registre o alerta</h3><p>Foto recente, características reconhecíveis e o último ponto conhecido.</p></div><b>↗</b></article>
            <article><span>02</span><div><h3>A rede cruza as pistas</h3><p>Os alertas ficam disponíveis por região, horário, espécie e porte.</p></div><b>↗</b></article>
            <article><span>03</span><div><h3>Atualize o desfecho</h3><p>Avistamentos chegam ao responsável e o reencontro encerra a busca.</p></div><b>↗</b></article>
          </div>
        </div>
      </section>

      <section className="community-proof">
        <div className="container proof-grid">
          <div className="proof-quote"><span>“</span><blockquote>Achei a Mel na rua de cima porque reconheci a bandana vermelha no alerta.</blockquote><p>— Relato da rede / Jardim Paulista</p></div>
          <div className="proof-data"><span className="section-number">03</span><p>REENCONTROS CONFIRMADOS</p><strong>142</strong><small>desde o início do projeto</small></div>
        </div>
      </section>

      <section className="final-cta-section">
        <div className="container final-cta">
          <span className="cta-label">A BUSCA COMEÇA AQUI</span>
          <h2>Tem uma foto.<br />Tem um local.<br /><em>Publique.</em></h2>
          <div><p>Leva menos de três minutos para colocar toda a região em alerta.</p><Link className="button button-light" href="/publicar">CRIAR ALERTA <span>↗</span></Link></div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
