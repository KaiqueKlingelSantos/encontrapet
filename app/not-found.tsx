import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false } };

/** Endereço inexistente ou alerta que saiu do ar (encerrado, removido ou ainda em análise). */
export default function NotFound() {
  return (
    <main className="page narrow">
      <h1>Página não encontrada</h1>
      <p>O endereço pode estar errado, ou o alerta já foi encerrado pelo responsável.</p>
      <div className="actions">
        <Link className="button" href="/animais">Ver animais publicados</Link>
        <Link className="button ghost" href="/procurar">Procurar por foto</Link>
        <Link className="button ghost" href="/">Página inicial</Link>
      </div>
    </main>
  );
}
