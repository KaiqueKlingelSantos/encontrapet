"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, message, useApi, type Me } from "./api";

/** Mostra o conteúdo só para quem entrou e aceitou os termos. */
export function MemberGate({ returnTo, reason, children }: { returnTo: string; reason: string; children: React.ReactNode }) {
  const { data, error, reload } = useApi<Me>("/api/me");
  const [failure, setFailure] = useState("");
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p className="muted">Carregando…</p>;
  if (!data.user) {
    return (
      <div className="panel">
        <p>{reason}</p>
        <a className="button" href={`/auth/login?return_to=${encodeURIComponent(returnTo)}`}>Entrar com Google</a>
      </div>
    );
  }
  if (data.user.termsAccepted) return <>{children}</>;

  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/terms", { method: "POST", body: { accept: form.get("accept") === "on", adult: form.get("adult") === "on" } });
      reload();
    } catch (problem) { setFailure(message(problem)); }
  }

  return (
    <form className="panel" onSubmit={accept}>
      <h2>Antes de continuar</h2>
      <label className="check"><input type="checkbox" name="adult" required /> Tenho 18 anos ou mais.</label>
      <label className="check"><input type="checkbox" name="accept" required /> <span>Li e aceito os <Link href="/termos" target="_blank">Termos de uso</Link> e a <Link href="/privacidade" target="_blank">Política de privacidade</Link>.</span></label>
      {failure && <p className="error" role="alert">{failure}</p>}
      <button className="button" type="submit">Aceitar e continuar</button>
    </form>
  );
}
