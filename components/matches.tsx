"use client";

import { useEffect, useState } from "react";
import { api, message, type Listing } from "./api";
import { Cards } from "./ui";

/** Envia a foto à IA e mostra os alertas visualmente mais próximos. */
export function Matches({ photo, species, looking }: { photo: Blob; species: string; looking: "lost" | "seen" }) {
  const [result, setResult] = useState<{ matches?: Listing[]; error?: string }>({});
  useEffect(() => {
    let current = true;
    setResult({});
    api<{ matches: Listing[] }>(`/api/match?${new URLSearchParams({ species, looking })}`, { method: "POST", photo }).then(
      (data) => current && setResult({ matches: data.matches }),
      (error) => current && setResult({ error: message(error) }),
    );
    return () => { current = false; };
  }, [photo, species, looking]);

  if (result.error) return <p className="error" role="alert">{result.error}</p>;
  if (!result.matches) return <p className="muted" role="status">Comparando a foto com os alertas…</p>;
  if (!result.matches.length) return <div className="panel"><p>Ainda não há alertas para comparar. Publique o seu para que outras pessoas encontrem.</p></div>;
  return (
    <section>
      <h2>Possíveis parecidos</h2>
      <p className="notice">A inteligência artificial ordena por semelhança visual e <strong>pode errar</strong>. Confira cor, marcas e local, e nunca pague para receber um animal de volta.</p>
      <Cards listings={result.matches} />
    </section>
  );
}
