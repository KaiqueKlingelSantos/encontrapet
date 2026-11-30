"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, date, message } from "../../components/api";
import { REASONS } from "../../lib/site";

type Status = { status: "open" | "removed" | "kept"; note: string | null; pending: number; createdAt: number };
const LABEL = { open: "Em análise", removed: "Conteúdo removido", kept: "Conteúdo mantido" };

export function Report() {
  const [listingId, setListingId] = useState("");
  const [protocol, setProtocol] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [created, setCreated] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function run(task: () => Promise<void>) {
    setError(""); setNotice("");
    try { await task(); } catch (problem) { setError(message(problem)); }
  }
  const lookup = (value: string) => run(async () => { setStatus(null); setStatus(await api<Status>(`/api/reports/${encodeURIComponent(value.trim())}`)); });

  // Preenche o formulário com os dados do link; precisa rodar depois da hidratação.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o endereço só existe no navegador
    setListingId(params.get("anuncio") ?? "");
    const value = params.get("protocolo");
    if (value) { setProtocol(value); lookup(value); }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- executa uma vez, ao abrir a página
  }, []);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => setCreated((await api<{ protocol: string }>("/api/reports", { method: "POST", body })).protocol));
  }
  function contest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => { await api(`/api/reports/${encodeURIComponent(protocol.trim())}/contest`, { method: "POST", body }); setNotice("Contestação recebida. Ela será analisada."); });
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="success" role="status">{notice}</p>}
      {created ? (
        <div className="success" role="status"><strong>Denúncia recebida.</strong> Anote seu protocolo: <code>{created}</code></div>
      ) : (
        <form className="panel" onSubmit={send}>
          <label>Código do anúncio ou produto (vem preenchido pelo link “Denunciar”)<input name="listingId" required value={listingId} onChange={(event) => setListingId(event.target.value)} /></label>
          <label>Motivo<select name="reason" required defaultValue=""><option value="" disabled>Selecione</option>{Object.entries(REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Explique o problema e por que é irregular<textarea name="details" required rows={4} maxLength={1000} /></label>
          <label>Seu nome<input name="reporterName" required maxLength={80} /></label>
          <label>Seu e-mail<input name="reporterEmail" type="email" required maxLength={120} /></label>
          <button className="button" type="submit">Enviar denúncia</button>
        </form>
      )}
      <h2>Acompanhar protocolo</h2>
      <form className="panel" onSubmit={(event) => { event.preventDefault(); lookup(protocol); }}>
        <label>Protocolo<input value={protocol} onChange={(event) => setProtocol(event.target.value)} required /></label>
        <button className="button ghost" type="submit">Consultar</button>
      </form>
      {status && (
        <div className="panel">
          <p><strong>{LABEL[status.status]}</strong> · enviada em {date(status.createdAt)}{status.pending && status.status !== "open" ? " · contestação em análise" : ""}</p>
          {status.note && <p>Fundamento: {status.note}</p>}
          {status.status !== "open" && <form onSubmit={contest}><label>Contestar a decisão<textarea name="text" required rows={3} maxLength={1000} /></label><button className="button ghost" type="submit">Enviar contestação</button></form>}
        </div>
      )}
    </>
  );
}
