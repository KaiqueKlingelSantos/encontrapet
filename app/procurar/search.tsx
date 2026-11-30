"use client";

import { useState } from "react";
import { PhotoInput } from "../../components/camera";
import { Matches } from "../../components/matches";

export function PhotoSearch() {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [species, setSpecies] = useState("");
  const [looking, setLooking] = useState<"lost" | "seen">("seen");
  const [query, setQuery] = useState<{ photo: Blob; species: string; looking: "lost" | "seen" } | null>(null);
  return (
    <>
      <div className="panel">
        <label>Você quer…
          <select value={looking} onChange={(event) => setLooking(event.target.value as "lost" | "seen")}>
            <option value="seen">Achar meu animal entre os avistados</option>
            <option value="lost">Achar a família de um animal que vi</option>
          </select>
        </label>
        <label>Espécie
          <select value={species} onChange={(event) => setSpecies(event.target.value)}><option value="" disabled>Selecione</option><option>Cachorro</option><option>Gato</option></select>
        </label>
        <PhotoInput onPhoto={setPhoto} />
        <button type="button" className="button" disabled={!photo || !species} onClick={() => setQuery({ photo: photo!, species, looking })}>Comparar foto</button>
      </div>
      {query && <Matches {...query} />}
    </>
  );
}
