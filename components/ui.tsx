import Link from "next/link";
import { SITE } from "../lib/site";
import type { Listing } from "./api";
import { date } from "./format";

export function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <Link className="brand" href="/"><img src="/logo-encontrapet.png" alt="" width={40} height={40} />Encontra<strong>Pet</strong></Link>
        <nav aria-label="Principal">
          <Link href="/animais">Alertas</Link>
          <Link href="/adocao">Adoção</Link>
          <Link href="/lojas">Lojas</Link>
          <Link href="/procurar">Buscar por foto</Link>
          <Link href="/meus-anuncios">Minha conta</Link>
          <Link className="button" href="/publicar">Publicar</Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <strong>EncontraPet</strong>
          <p>Rede local para reencontrar animais em {SITE.city} e região. Gratuito para quem procura.</p>
        </div>
        <nav aria-label="Informações">
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de uso</Link>
          <Link href="/denunciar">Denunciar conteúdo</Link>
          <Link href="/anuncie">Anuncie aqui</Link>
        </nav>
        <p className="operator">{SITE.operatorName}<br />{SITE.operatorDocument}<br />{SITE.operatorAddress}<br />{SITE.contactEmail}<br />Representante legal: {SITE.representative}</p>
      </div>
    </footer>
  );
}

export function Page({ title, intro, children, narrow = false }: { title: string; intro?: string; children: React.ReactNode; narrow?: boolean }) {
  return (
    <main className={`container page ${narrow ? "narrow" : ""}`}>
      <h1>{title}</h1>
      {intro && <p className="lead">{intro}</p>}
      {children}
    </main>
  );
}

export function statusLabel({ status, state }: Pick<Listing, "status" | "state">) {
  if (state === "pending") return "Em análise";
  if (state === "rejected") return "Não aprovado";
  if (state === "removed") return "Removido";
  if (state === "resolved") return status === "adoption" ? "Adotado" : "Reencontrado";
  return { lost: "Desaparecido", seen: "Avistado", adoption: "Para adoção" }[status];
}

export function Cards({ listings }: { listings: Listing[] }) {
  return (
    <ul className="cards">
      {listings.map((listing) => (
        <li key={listing.id} className="card">
          <Link href={`/animais/${listing.id}`}>
            <img src={listing.photoUrl} alt={`Foto de ${listing.name}`} loading="lazy" />
            <span className={`tag ${listing.status}`}>{statusLabel(listing)}</span>
            <strong>{listing.name}</strong>
            <span>{listing.species} · {listing.color} · {listing.size}</span>
            <span className="muted">{listing.neighborhood}, {listing.city} · {listing.status === "adoption" ? listing.age : date(listing.eventDate)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
