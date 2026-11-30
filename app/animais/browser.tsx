"use client";

import { useEffect, useState } from "react";
import { useApi, type Listing } from "../../components/api";
import { Cards } from "../../components/ui";

const EMPTY = { q: "", status: "", species: "", size: "" };
const PAGE = 24;

export function Browser() {
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => { setApplied(filters); setOffset(0); }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const params = new URLSearchParams(Object.entries({ ...applied, limit: String(PAGE), offset: String(offset) }).filter(([, value]) => value));
  const { data, error } = useApi<{ listings: Listing[]; more: boolean }>(`/api/listings?${params}`);
  const select = (key: keyof typeof EMPTY, label: string, options: [string, string][]) => (
    <label>{label}
      <select value={filters[key]} onChange={(event) => setFilters({ ...filters, [key]: event.target.value })}>
        <option value="">Todos</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <div className="filters">
        <label>Buscar<input value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} placeholder="Nome, cor ou bairro" /></label>
        {select("status", "Situação", [["lost", "Desaparecidos"], ["seen", "Avistados"]])}
        {select("species", "Espécie", [["Cachorro", "Cachorro"], ["Gato", "Gato"]])}
        {select("size", "Porte", [["Pequeno", "Pequeno"], ["Médio", "Médio"], ["Grande", "Grande"]])}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (data.listings.length ? <Cards listings={data.listings} /> : <div className="panel"><p>Nenhum alerta com esses filtros.</p><button type="button" className="button ghost" onClick={() => setFilters(EMPTY)}>Limpar filtros</button></div>)}
      {data && (offset > 0 || data.more) && (
        <div className="actions">
          <button type="button" className="button ghost" disabled={!offset} onClick={() => setOffset(offset - PAGE)}>Anteriores</button>
          <button type="button" className="button ghost" disabled={!data.more} onClick={() => setOffset(offset + PAGE)}>Próximos</button>
        </div>
      )}
    </>
  );
}
