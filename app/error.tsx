"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Falha inesperada ao montar a página: mensagem amigável em vez da tela técnica. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="page narrow">
      <h1>Algo deu errado</h1>
      <p>Não conseguimos carregar esta página agora. Tente de novo em alguns instantes.</p>
      {error.digest && <p className="muted">Código do erro: {error.digest}</p>}
      <div className="actions">
        <button type="button" className="button" onClick={reset}>Tentar de novo</button>
        <Link className="button ghost" href="/">Página inicial</Link>
      </div>
    </main>
  );
}
