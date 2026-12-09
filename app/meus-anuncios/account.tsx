"use client";

import Link from "next/link";
import { useState } from "react";
import { api, date, message, useApi, type Listing, type Me } from "../../components/api";
import { statusLabel } from "../../components/ui";

type Mine = Listing & {
  reviewNote: string | null;
  sightings: { senderName: string; place: string; message: string; phone: string | null; createdAt: number }[];
  moderation: { protocol: string; status: string; note: string }[];
};

export function Account() {
  const me = useApi<Me>("/api/me");
  if (me.error) return <p className="error" role="alert">{me.error}</p>;
  if (!me.data) return <p className="muted">Carregando…</p>;
  if (!me.data.user) return <div className="panel"><p>Entre para ver seus anúncios e as pistas recebidas.</p><a className="button" href="/auth/login?return_to=/meus-anuncios">Entrar com Google</a></div>;
  return <Dashboard me={me.data} />;
}

function Dashboard({ me }: { me: Me }) {
  const { data, error, reload } = useApi<{ listings: Mine[] }>("/api/listings/mine");
  const [confirming, setConfirming] = useState("");
  const [failure, setFailure] = useState("");

  async function run(path: string, method: string, after: () => void) {
    setFailure("");
    try { await api(path, { method }); setConfirming(""); after(); } catch (problem) { setFailure(message(problem)); }
  }
  const leave = () => window.location.assign("/");

  /** Ação destrutiva em dois cliques, sem janelas do navegador. */
  const confirmButton = (id: string, label: string, action: () => void) => (
    <button type="button" className="button ghost" onClick={() => (confirming === id ? action() : setConfirming(id))}>{confirming === id ? `Confirmar: ${label.toLowerCase()}` : label}</button>
  );

  return (
    <>
      <div className="title-row"><p>Olá, <strong>{me.user!.name}</strong></p><span className="actions">{me.admin && <Link href="/admin">Administração</Link>}<button type="button" className="link" onClick={() => run("/auth/logout", "POST", leave)}>Sair</button><button type="button" className="link" onClick={() => run("/api/account/logout-all", "POST", leave)}>Sair de todos os aparelhos</button></span></div>
      {(error || failure) && <p className="error" role="alert">{error || failure}</p>}
      {data && !data.listings.length && <div className="panel"><p>Você ainda não publicou alertas.</p><Link className="button" href="/publicar">Publicar alerta</Link></div>}
      {data?.listings.map((listing) => (
        <article key={listing.id} className="panel mine">
          <img src={listing.photoUrl} alt="" />
          <div>
            <span className={`tag ${listing.status}`}>{statusLabel(listing)}</span>
            <h2>{listing.name}</h2>
            <p className="muted">{listing.neighborhood}, {listing.city} · {date(listing.eventDate)}</p>
            {listing.state === "pending" && <p className="notice">Aguardando aprovação para aparecer na página de adoção.</p>}
            {listing.state === "rejected" && <p className="notice">Não aprovado. Motivo: {listing.reviewNote}. Você pode excluir e enviar novamente.</p>}
            {listing.moderation.map((item) => <p key={item.protocol} className="notice">Moderação: anúncio {item.status === "removed" ? "removido" : "mantido"}. Motivo: {item.note}. <Link href={`/denunciar?protocolo=${item.protocol}`}>Ver ou contestar</Link></p>)}
            {listing.status !== "adoption" && (
              <>
                <h3>Pistas recebidas ({listing.sightings.length})</h3>
                {listing.sightings.map((item) => <blockquote key={`${item.createdAt}-${item.senderName}`}><strong>{item.place}</strong><br />{item.message}<br /><span className="muted">{item.senderName} · {date(item.createdAt)}{item.phone ? ` · ${item.phone}` : ""}</span></blockquote>)}
              </>
            )}
            <div className="actions">
              {listing.state === "active" && <><Link className="button ghost" href={`/animais/${listing.id}`}>Ver anúncio</Link>{confirmButton(`r${listing.id}`, listing.status === "adoption" ? "Marcar como adotado" : "Marcar como reencontrado", () => run(`/api/listings/${listing.id}/resolve`, "POST", reload))}</>}
              {confirmButton(`d${listing.id}`, "Excluir", () => run(`/api/listings/${listing.id}`, "DELETE", reload))}
            </div>
          </div>
        </article>
      ))}
      <section>
        <h2>Seus dados</h2>
        <p>Baixe uma cópia ou apague sua conta, anúncios, fotos e pistas. Registros de acesso são mantidos por 6 meses, como exige a lei, e denúncias já registradas são preservadas.</p>
        <div className="actions">
          <a className="button ghost" href="/api/account/export" download="meus-dados-encontrapet.json">Baixar meus dados</a>
          {confirmButton("account", "Excluir minha conta", () => run("/api/account", "DELETE", leave))}
        </div>
      </section>
    </>
  );
}
