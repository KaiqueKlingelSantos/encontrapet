import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header, PetCard } from "../../ui";
import { getPet, pets } from "../../../lib/pets";
import { getStoredPet } from "../../../lib/server-pets";
import { SightingForm } from "./sighting-form";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const pet = getPet(id) ?? await getStoredPet(id);
  if (!pet) return { title: "Alerta não encontrado", openGraph: { images: [] }, twitter: { images: [] } };
  const description = `${pet.name} — ${pet.status === "lost" ? "desaparecido" : "avistado"} em ${pet.neighborhood}, ${pet.city}.`;
  return { title: pet.name, description, openGraph: { title: `${pet.name} | EncontraPet`, description, images: [] }, twitter: { title: `${pet.name} | EncontraPet`, description, images: [] } };
}

export default async function AnimalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pet = getPet(id) ?? await getStoredPet(id);
  if (!pet) notFound();
  const whatsapp = pet.contactPhone.replace(/\D/g, "");
  const related = pets.filter((item) => item.id !== pet.id).slice(0, 3);

  return (
    <main>
      <Header />
      <section className="detail-section container">
        <Link className="back-link" href="/animais">← Voltar para os alertas</Link>
        <div className="detail-grid">
          <div className={`detail-art pet-art ${pet.artClass}`}>
            {pet.imageUrl ? <img className="pet-uploaded-image" src={pet.imageUrl} alt={`${pet.name}, ${pet.breed}`} /> : <span className="pet-letter" aria-label={pet.species}>{pet.species === "Cachorro" ? "C" : "G"}</span>}
            <span className={`status-pill ${pet.status}`}><i />{pet.status === "lost" ? "Desaparecido" : "Avistado"}</span>
          </div>
          <div className="detail-content">
            <div className="detail-title"><div><span className="kicker">ALERTA #{pet.id.toUpperCase()}</span><h1>{pet.name}</h1><p>{pet.breed}</p></div><button className="share-button" type="button" aria-label="Compartilhar alerta">↗</button></div>
            <div className="detail-location"><span>⌖</span><div><strong>{pet.neighborhood}, {pet.city} — SP</strong><p>{pet.reference} · {pet.date}</p></div></div>
            <div className="facts-grid"><div><span>Espécie</span><strong>{pet.species}</strong></div><div><span>Cor</span><strong>{pet.color}</strong></div><div><span>Porte</span><strong>{pet.size}</strong></div><div><span>Sexo</span><strong>{pet.gender}</strong></div></div>
            <div className="description-block"><h2>Sobre {pet.name === "Sem nome" ? "o animal" : pet.name}</h2><p>{pet.description}</p></div>
            <div className="contact-card"><div className="contact-avatar">{pet.contactName.charAt(0)}</div><div><span>Contato responsável</span><strong>{pet.contactName}</strong><p>Informe que encontrou a ficha no EncontraPet.</p></div><a className="button button-primary" href={`https://wa.me/55${whatsapp}`} target="_blank" rel="noreferrer">ABRIR WHATSAPP</a></div>
            <SightingForm petName={pet.name} />
          </div>
        </div>
      </section>
      <section className="related-section"><div className="container"><div className="section-heading"><div><span className="kicker">MESMO RAIO DE BUSCA</span><h2>Outras fichas recentes</h2></div><Link className="text-link" href="/animais">ABRIR ARQUIVO ↗</Link></div><div className="pet-grid">{related.map((item) => <PetCard pet={item} key={item.id} />)}</div></div></section>
      <Footer />
    </main>
  );
}
