"use client";

import { useEffect, useMemo, useState } from "react";
import { PetCard } from "../ui";
import { pets as initialPets, type Pet, type PetStatus } from "../../lib/pets";

type StatusFilter = "all" | PetStatus;

export function PetBrowser() {
  const [allPets, setAllPets] = useState<Pet[]>(initialPets);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [species, setSpecies] = useState("all");
  const [size, setSize] = useState("all");

  useEffect(() => {
    const requestedStatus = new URLSearchParams(window.location.search).get("status");
    if (requestedStatus === "lost" || requestedStatus === "seen") setStatus(requestedStatus);
    fetch("/api/animais").then((response) => response.ok ? response.json() : null).then((payload) => {
      if (payload?.animals?.length) setAllPets([...payload.animals, ...initialPets]);
    }).catch(() => undefined);
  }, []);

  const filtered = useMemo(() => allPets.filter((pet) => {
    const haystack = `${pet.name} ${pet.breed} ${pet.color} ${pet.neighborhood} ${pet.city}`.toLocaleLowerCase("pt-BR");
    return (!query || haystack.includes(query.toLocaleLowerCase("pt-BR")))
      && (status === "all" || pet.status === status)
      && (species === "all" || pet.species === species)
      && (size === "all" || pet.size === size);
  }), [allPets, query, size, species, status]);

  function clearFilters() { setQuery(""); setStatus("all"); setSpecies("all"); setSize("all"); }

  return (
    <section className="listing-section container">
      <div className="filter-panel" aria-label="Filtros de busca">
        <label className="search-field"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome, raça, cor ou bairro" aria-label="Pesquisar animais" /></label>
        <label><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}><option value="all">Todos</option><option value="lost">Desaparecidos</option><option value="seen">Avistados</option></select></label>
        <label><span>Espécie</span><select value={species} onChange={(event) => setSpecies(event.target.value)}><option value="all">Todas</option><option>Cachorro</option><option>Gato</option></select></label>
        <label><span>Porte</span><select value={size} onChange={(event) => setSize(event.target.value)}><option value="all">Todos</option><option>Pequeno</option><option>Médio</option><option>Grande</option></select></label>
        <button className="clear-button" onClick={clearFilters} type="button">Limpar</button>
      </div>
      <div className="results-bar"><p><strong>{filtered.length}</strong> alertas encontrados</p><span>Mais recentes primeiro</span></div>
      {filtered.length ? <div className="pet-grid listing-grid">{filtered.map((pet) => <PetCard key={`${pet.id}-${pet.status}`} pet={pet} />)}</div> : <div className="empty-state"><span>⌕</span><h2>Nenhum alerta encontrado</h2><p>Tente remover algum filtro ou pesquisar outro bairro.</p><button className="button button-secondary" onClick={clearFilters}>Limpar filtros</button></div>}
    </section>
  );
}
