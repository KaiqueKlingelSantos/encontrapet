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
  const call = listing.status === "adoption" ? "Adote ou compartilhe." : "Ajude a compartilhar.";
  const description = `${listing.species} ${listing.color} em ${listing.neighborhood}, ${listing.city}. ${call}`;
  // A foto na prévia do link é o que faz o alerta circular no WhatsApp.
  const images = [new URL(listing.photoUrl, bindings.SITE_URL).toString()];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function ListingPage({ params }: Props) {
  const listing = await load((await params).id);
  if (!listing) notFound();
  const adoption = listing.status === "adoption";
  return (
    <main className="container page">
      <Link href={adoption ? "/adocao" : "/animais"}>{adoption ? "← Voltar à adoção" : "← Voltar aos alertas"}</Link>
      <article className="detail">
        <img src={listing.photoUrl} alt={`Foto de ${listing.name}`} />
        <div>
          <span className={`tag ${listing.status}`}>{statusLabel(listing)}</span>
          <h1>{listing.name}</h1>
          <p className="lead">{listing.neighborhood}, {listing.city}</p>
          {!adoption && <p className="muted">{listing.reference} · {date(listing.eventDate)}</p>}
          <dl className="facts">
            <div><dt>Espécie</dt><dd>{listing.species}</dd></div>
            <div><dt>Cor</dt><dd>{listing.color}</dd></div>
            <div><dt>Porte</dt><dd>{listing.size}</dd></div>
            <div><dt>Sexo</dt><dd>{listing.gender}</dd></div>
            {adoption && (
              <>
                <div><dt>Idade</dt><dd>{listing.age}</dd></div>
                <div><dt>Castrado</dt><dd>{listing.neutered}</dd></div>
                <div><dt>Vacinado</dt><dd>{listing.vaccinated}</dd></div>
              </>
            )}
          </dl>
          <p className="description">{listing.description}</p>
          {adoption && <p className="notice">Adoção é gratuita: não pague nada. Conheça o animal antes e assine o <Link href="/termo-adocao">termo de adoção responsável</Link>. As informações de saúde são declaradas por quem publicou.</p>}
          <Actions id={listing.id} name={listing.name} adoption={adoption} />
        </div>
      </article>
      <Sponsors />
    </main>
  );
}
