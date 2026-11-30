"use client";

import Link from "next/link";
import { useApi } from "./api";

/** Publicidade sempre identificada como tal (CDC, art. 36). */
export function Sponsors() {
  const { data } = useApi<{ sponsors: { id: string; name: string; tagline: string }[] }>("/api/sponsors");
  if (!data) return null;
  return (
    <aside className="sponsors" aria-label="Publicidade">
      <span className="sponsors-label">Publicidade</span>
      {data.sponsors.map((sponsor) => (
        <a key={sponsor.id} href={`/api/sponsors/${sponsor.id}/visit`} target="_blank" rel="sponsored noopener">
          <strong>{sponsor.name}</strong><span>{sponsor.tagline}</span>
        </a>
      ))}
      {!data.sponsors.length && <Link href="/anuncie"><strong>Seu negócio aqui</strong><span>Apoie os reencontros da cidade</span></Link>}
    </aside>
  );
}
