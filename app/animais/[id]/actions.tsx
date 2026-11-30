"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, message } from "../../../components/api";
import { MemberGate } from "../../../components/gate";

export function Actions({ id, name, adoption }: { id: string; name: string; adoption: boolean }) {
  const [open, setOpen] = useState<"contact" | "sighting" | null>(null);
  const [contact, setContact] = useState<{ name: string; whatsapp: string } | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true); setFeedback("");
    try { await task(); } catch (error) { setFeedback(message(error)); } finally { setBusy(false); }
  }

  async function share() {
    const data = { title: adoption ? `Para adoção: ${name}` : `Ajude a encontrar: ${name}`, url: window.location.href };
    if (navigator.share) { await navigator.share(data).catch(() => undefined); return; }
    await run(async () => { await navigator.clipboard.writeText(data.url); setFeedback("Link copiado."); });
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => { await api(`/api/listings/${id}/sightings`, { method: "POST", body }); setSent(true); });
  }

  return (
    <div>
      <div className="actions">
        <button type="button" className="button" onClick={() => setOpen("contact")}>{adoption ? "Quero adotar" : "Falar com o responsável"}</button>
        {!adoption && <button type="button" className="button ghost" onClick={() => setOpen("sighting")}>Tenho uma pista</button>}
        <button type="button" className="button ghost" onClick={share}>Compartilhar</button>
      </div>
      {feedback && <p className="error" role="alert">{feedback}</p>}
      {open && (
        <MemberGate returnTo={`/animais/${id}`} reason="Para proteger o contato das pessoas contra golpes, entre na sua conta.">
          {open === "contact" ? (
            <div className="panel">
              {contact ? <><p>Responsável: <strong>{contact.name}</strong></p><a className="button" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a></>
                : <button type="button" className="button" disabled={busy} onClick={() => run(async () => setContact(await api(`/api/listings/${id}/contact`, { method: "POST" })))}>{busy ? "Aguarde…" : "Mostrar contato"}</button>}
            </div>
          ) : sent ? (
            <p className="success" role="status">Pista registrada. Ela aparece na conta de quem publicou o alerta. Se for urgente, fale também pelo WhatsApp.</p>
          ) : (
            <form className="panel" onSubmit={send}>
              <label>Onde você viu?<input name="place" required maxLength={160} /></label>
              <label>O que aconteceu?<textarea name="message" required maxLength={600} rows={3} /></label>
              <label>Seu telefone (opcional, o responsável verá)<input name="phone" inputMode="tel" maxLength={30} /></label>
              <button className="button" type="submit" disabled={busy}>{busy ? "Enviando…" : "Enviar pista"}</button>
            </form>
          )}
        </MemberGate>
      )}
      <p><Link className="muted" href={`/denunciar?anuncio=${id}`}>Denunciar este anúncio</Link></p>
    </div>
  );
}
