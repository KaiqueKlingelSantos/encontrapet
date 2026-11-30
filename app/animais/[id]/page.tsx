import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "cloudflare:workers";
import { date } from "../../../components/format";
import { Sponsors } from "../../../components/sponsors";
import { statusLabel } from "../../../components/ui";
import { findActive, publicListing } from "../../../lib/server/listings";
import type { Env } from "../../../lib/server/types";
import { Actions } from "./actions";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const bindings = env as unknown as Env;

async function load(id: string) {
  const row = await findActive(bindings.DB, id);
  return row ? publicListing(row) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await load((await params).id);
  if (!listing) return { title: "Alerta não encontrado" };
  const title = `${statusLabel(listing)}: ${listing.name}`;
  const description = `${listing.species} ${listing.color} em ${listing.neighborhood}, ${listing.city}. Ajude a compartilhar.`;
  // A foto na prévia do link é o que faz o alerta circular no WhatsApp.
  const images = [new URL(listing.photoUrl, bindings.SITE_URL).toString()];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function ListingPage({ params }: Props) {
  const listing = await load((await params).id);
  if (!listing) notFound();
  return (
    <main className="container page">
      <Link href="/animais">← Voltar aos alertas</Link>
      <article className="detail">
        <img src={listing.photoUrl} alt={`Foto de ${listing.name}`} />
        <div>
          <span className={`tag ${listing.status}`}>{statusLabel(listing)}</span>
          <h1>{listing.name}</h1>
          <p className="lead">{listing.neighborhood}, {listing.city}</p>
          <p className="muted">{listing.reference} · {date(listing.eventDate)}</p>
          <dl className="facts">
            <div><dt>Espécie</dt><dd>{listing.species}</dd></div>
            <div><dt>Cor</dt><dd>{listing.color}</dd></div>
            <div><dt>Porte</dt><dd>{listing.size}</dd></div>
            <div><dt>Sexo</dt><dd>{listing.gender}</dd></div>
          </dl>
          <p className="description">{listing.description}</p>
          <Actions id={listing.id} name={listing.name} />
        </div>
      </article>
      <Sponsors />
    </main>
  );
}
