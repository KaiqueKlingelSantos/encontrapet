"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { pets, type Pet } from "../../lib/pets";

export function MyListings() {
  const [items, setItems] = useState<Pet[]>(pets.slice(0, 2));
  const [demo, setDemo] = useState(true);
  const [resolved, setResolved] = useState<string[]>([]);
  useEffect(() => { fetch("/api/animais?mine=1").then((response) => response.ok ? response.json() : null).then((payload) => { if (payload?.animals?.length) { setItems(payload.animals); setDemo(false); } }).catch(() => undefined); }, []);

  async function markResolved(id: string) { setResolved((current) => [...current, id]); await fetch(`/api/animais/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ resolved: true }) }).catch(() => undefined); }
  return <div className="my-listings"><div className="dashboard-title"><div><h2>Meus anúncios</h2><p>{demo ? "Exemplos de como seus anúncios aparecerão." : `${items.length} anúncios publicados por você.`}</p></div><Link className="button button-primary" href="/publicar">NOVO ALERTA</Link></div><div className="listing-table">{items.map((pet) => <article key={pet.id} className={resolved.includes(pet.id) ? "resolved" : ""}><div className={`mini-pet-art ${pet.artClass}`}>{pet.imageUrl ? <img src={pet.imageUrl} alt="" /> : <span>{pet.species === "Gato" ? "G" : "C"}</span>}</div><div className="my-pet-info"><span className={`status-pill ${resolved.includes(pet.id) ? "resolved-pill" : pet.status}`}>{resolved.includes(pet.id) ? "Reencontrado" : pet.status === "lost" ? "Desaparecido" : "Avistado"}</span><h3>{pet.name}</h3><p>{pet.neighborhood} · {pet.time}</p></div><div className="listing-views"><strong>{pet.id.length * 18 + 47}</strong><span>visualizações</span></div><div className="listing-actions"><Link href={`/animais/${pet.id}`}>Ver anúncio</Link>{!resolved.includes(pet.id) && <button type="button" onClick={() => markResolved(pet.id)}>Marcar como encontrado</button>}</div></article>)}</div></div>;
}
