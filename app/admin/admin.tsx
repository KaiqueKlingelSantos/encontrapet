"use client";

import { useState, type FormEvent } from "react";
import { api, date, message, useApi } from "../../components/api";
import { Adoptions } from "./adoptions";
import { Products } from "./products";
import { REASONS } from "../../lib/site";

type Report = { protocol: string; listingId: string; reporterName: string; reporterEmail: string; reason: string; details: string; status: string; contest: string | null; createdAt: number; listingName: string | null; listingDescription: string | null; photoKey: string | null };
type Sponsor = { id: string; name: string; url: string; advertiserDocument: string; advertiserContact: string; whatsapp: string | null; address: string | null; endsAt: number; clicks: number };

export function Admin() {
  const reports = useApi<{ reports: Report[] }>("/api/admin/reports");
  const sponsors = useApi<{ sponsors: Sponsor[] }>("/api/admin/sponsors");
  const [error, setError] = useState("");
  // Momento em que a tela abriu: referência para "patrocínio vigente".
  const [now] = useState(() => Date.now());
  if (reports.error) return <p className="error" role="alert">{reports.error}</p>;

  async function run(task: () => Promise<unknown>) {
    setError("");
    try { await task(); reports.reload(); sponsors.reload(); } catch (problem) { setError(message(problem)); }
  }

  function decide(event: FormEvent<HTMLFormElement>, protocol: string) {
    event.preventDefault();
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const note = new FormData(event.currentTarget).get("note");
    run(() => api(`/api/admin/reports/${protocol}`, { method: "POST", body: { action, note } }));
  }

  function addSponsor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    run(async () => { await api("/api/admin/sponsors", { method: "POST", body }); form.reset(); });
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <Adoptions />
      <h2>Denúncias pendentes ({reports.data?.reports.length ?? 0})</h2>
      {reports.data?.reports.map((report) => (
        <form key={report.protocol} className="panel" onSubmit={(event) => decide(event, report.protocol)}>
          <p><strong>{REASONS[report.reason]}</strong> · {date(report.createdAt)} · {report.reporterName} ({report.reporterEmail})</p>
          <p>{report.details}</p>
          {report.contest && <p className="notice">Contestação (decisão atual: {report.status === "removed" ? "removido" : "mantido"}): {report.contest}</p>}
          <p className="muted">Anúncio ou produto {report.listingId}: {report.listingName ?? "já excluído"} — {report.listingDescription}</p>
          {report.photoKey && <img className="thumb" src={`/api/photos/${report.photoKey}`} alt="Foto do anúncio (oculta se removido)" />}
          <label>Fundamento da decisão (o denunciante e o autor verão)<textarea name="note" required maxLength={1000} rows={2} /></label>
          <div className="actions"><button className="button" value="remove">Remover conteúdo</button><button className="button ghost" value="keep">Manter conteúdo</button></div>
        </form>
      ))}
      <h2>Patrocinadores</h2>
      <form className="panel grid" onSubmit={addSponsor}>
        <label>Nome<input name="name" required maxLength={60} /></label>
        <label>Chamada<input name="tagline" required maxLength={90} /></label>
        <label className="full">Link (https)<input name="url" type="url" required /></label>
        <label>CPF ou CNPJ<input name="advertiserDocument" required /></label>
        <label>Contato<input name="advertiserContact" required maxLength={120} /></label>
        <label>Duração em dias<input name="days" type="number" min={1} max={366} defaultValue={30} required /></label>
        <label>WhatsApp da loja (para vender na vitrine)<input name="whatsapp" inputMode="tel" maxLength={30} /></label>
        <label className="full">Endereço da loja (para vender na vitrine)<input name="address" maxLength={160} /></label>
        <button className="button full">Ativar patrocínio</button>
      </form>
      <Products stores={(sponsors.data?.sponsors ?? []).filter((sponsor) => sponsor.endsAt > now && sponsor.advertiserDocument.length === 14 && sponsor.whatsapp && sponsor.address)} />
      <h2>Patrocínios cadastrados</h2>
      {sponsors.data?.sponsors.map((sponsor) => (
        <div key={sponsor.id} className="panel">
          <p><strong>{sponsor.name}</strong> · {sponsor.clicks} clique(s) · até {date(sponsor.endsAt)}<br /><span className="muted">{sponsor.url} · {sponsor.advertiserDocument} · {sponsor.advertiserContact}</span></p>
          {sponsor.endsAt > now && <button type="button" className="button ghost" onClick={() => run(() => api(`/api/admin/sponsors/${sponsor.id}/end`, { method: "POST" }))}>Encerrar agora</button>}
        </div>
      ))}
    </>
  );
}
