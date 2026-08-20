import Link from "next/link";
import type { Pet } from "../lib/pets";

export function Header() {
  return (
    <header className="site-header">
      <div className="utility-bar"><div className="container"><span>OURINHOS / SP</span><span>REDE LOCAL DE BUSCA</span><span>ATUALIZADO EM TEMPO REAL</span></div></div>
      <div className="container header-inner">
        <Link className="brand" href="/" aria-label="EncontraPet — página inicial">
          <span className="brand-logo" aria-hidden="true"><img src="/logo-encontrapet.png" alt="" /></span>
          <span>ENCONTRA<strong>PET</strong></span>
        </Link>
        <nav className="main-nav" aria-label="Navegação principal">
          <Link href="/animais">Encontrar</Link>
          <Link href="/publicar">Publicar alerta</Link>
          <Link href="/#como-funciona">Como funciona</Link>
        </nav>
        <div className="header-actions">
          <Link className="account-link" href="/meus-anuncios">Minha conta</Link>
          <Link className="button button-small button-primary" href="/publicar">PUBLICAR ALERTA</Link>
        </div>
      </div>
    </header>
  );
}

export function PetCard({ pet, featured = false }: { pet: Pet; featured?: boolean }) {
  const statusLabel = pet.status === "lost" ? "Desaparecido" : "Avistado";
  return (
    <article className={`pet-card ${featured ? "pet-card-featured" : ""}`}>
      <Link className={`pet-art ${pet.artClass}`} href={`/animais/${pet.id}`} aria-label={`Ver detalhes de ${pet.name}`}>
        {pet.imageUrl ? <img className="pet-uploaded-image" src={pet.imageUrl} alt={`${pet.name}, ${pet.breed}`} /> : <span className="pet-letter" aria-label={pet.species}>{pet.species === "Cachorro" ? "C" : "G"}</span>}
        <span className={`status-pill ${pet.status}`}><i />{statusLabel}</span>
        <span className="card-index">EP / {pet.id.slice(0, 3).toUpperCase()}</span>
      </Link>
      <div className="pet-card-body">
        <div className="pet-title-row"><div><h3><Link href={`/animais/${pet.id}`}>{pet.name}</Link></h3><p>{pet.breed}</p></div><span className="card-arrow">↗</span></div>
        <div className="pet-meta"><span>{pet.neighborhood} / {pet.city}</span><span>{pet.time}</span><b>{pet.distance}</b></div>
      </div>
    </article>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div><Link className="brand footer-brand" href="/"><span className="brand-logo" aria-hidden="true"><img src="/logo-encontrapet.png" alt="" /></span><span>ENCONTRA<strong>PET</strong></span></Link><p>Uma rede local feita para aproximar pistas, pessoas e reencontros.</p></div>
        <div><h3>Encontre</h3><Link href="/animais">Todos os alertas</Link><Link href="/animais?status=lost">Desaparecidos</Link><Link href="/animais?status=seen">Avistados</Link></div>
        <div><h3>Participe</h3><Link href="/publicar">Publicar alerta</Link><Link href="/meus-anuncios">Meus anúncios</Link><Link href="/#como-funciona">Como funciona</Link></div>
        <div><h3>Projeto Integrador</h3><p>Engenharia de Software<br />6º semestre · UNIFIO</p></div>
      </div>
      <div className="container footer-bottom"><span>© 2026 ENCONTRAPET</span><span>OURINHOS / 22°58′S 49°52′W</span><span>Fotos demonstrativas: Unsplash</span></div>
    </footer>
  );
}
