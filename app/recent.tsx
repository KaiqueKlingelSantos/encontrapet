"use client";

import Link from "next/link";
import { useApi, type Listing } from "../components/api";
import { Cards } from "../components/ui";

export function Recent() {
  const { data, error } = useApi<{ listings: Listing[] }>("/api/listings?limit=8");
  const stats = useApi<{ active: number; reunited: number }>("/api/stats").data;
  return (
    <section>
      <div className="title-row"><h2>Alertas recentes</h2><Link href="/animais">Ver todos</Link></div>
      {stats && stats.active + stats.reunited > 0 && <p className="muted">{stats.active} alerta(s) ativo(s) · {stats.reunited} marcado(s) como reencontrado</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {data && (data.listings.length ? <Cards listings={data.listings} /> : <div className="panel"><p>Nenhum alerta publicado ainda.</p><Link className="button" href="/publicar">Publicar o primeiro</Link></div>)}
    </section>
  );
}
