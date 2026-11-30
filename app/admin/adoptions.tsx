"use client";

import { useState, type FormEvent } from "react";
import { api, message, useApi, type Listing } from "../../components/api";

type Pending = Listing & { contactName: string; contactPhone: string; ownerEmail: string | null };

export function Adoptions() {
  const { data, error, reload } = useApi<{ adoptions: Pending[] }>("/api/admin/adoptions");
  const [failure, setFailure] = useState("");

  async function review(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const note = new FormData(event.currentTarget).get("note");
    setFailure("");
    try { await api(`/api/admin/adoptions/${id}`, { method: "POST", body: { action, note } }); reload(); } catch (problem) { setFailure(message(problem)); }
  }

  return (
    <>
      <h2>Adoções para aprovar ({data?.adoptions.length ?? 0})</h2>
      {(error || failure) && <p className="error" role="alert">{error || failure}</p>}
      {data?.adoptions.map((item) => (
        <form key={item.id} className="panel" onSubmit={(event) => review(event, item.id)}>
          <img className="thumb" src={item.photoUrl} alt={`Foto de ${item.name}`} />
          <p><strong>{item.name}</strong> · {item.species} · {item.color} · {item.size} · {item.gender}<br />Idade: {item.age} · Castrado: {item.neutered} · Vacinado: {item.vaccinated}<br />{item.neighborhood}, {item.city}</p>
          <p className="description">{item.description}</p>
          <p className="muted">Responsável: {item.contactName} · {item.contactPhone} · {item.ownerEmail}</p>
          <label>Motivo (obrigatório para recusar; o autor verá)<input name="note" maxLength={500} /></label>
          <div className="actions"><button className="button" value="approve">Aprovar adoção</button><button className="button ghost" value="reject">Recusar</button></div>
        </form>
      ))}
    </>
  );
}
