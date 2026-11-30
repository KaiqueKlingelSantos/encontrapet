"use client";

import Link from "next/link";
import { useApi } from "../../components/api";
import { money } from "../../components/format";

type Shop = { id: string; name: string; tagline: string; document: string; address: string; products: { id: string; name: string; description: string; priceCents: number; photoUrl: string }[] };

/** Vitrine: conteúdo pago, por isso sempre marcado como publicidade (CDC, art. 36). */
export function Shops() {
  const { data, error } = useApi<{ shops: Shop[] }>("/api/shops");
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p className="muted">Carregando…</p>;
  if (!data.shops.length) {
    return <div className="panel"><p>Ainda não há lojas na vitrine.</p><Link className="button" href="/anuncie">Quero anunciar minha loja</Link></div>;
  }
  return (
    <>
      {data.shops.map((shop) => (
        <section key={shop.id}>
          <span className="sponsors-label">Publicidade</span>
          <h2>{shop.name}</h2>
          <p>{shop.tagline}<br /><span className="muted">CNPJ {shop.document} · {shop.address}</span></p>
          <ul className="cards">
            {shop.products.map((product) => (
              <li key={product.id} className="card">
                <div>
                  <img src={product.photoUrl} alt={product.name} loading="lazy" />
                  <strong>{product.name}</strong>
                  <span>{product.description}</span>
                  <span className="price">{money(product.priceCents)}</span>
                  <a className="button" href={`/api/products/${product.id}/visit`} target="_blank" rel="sponsored noopener">Pedir pelo WhatsApp</a>
                  <Link className="muted" href={`/denunciar?anuncio=${product.id}`}>Denunciar</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="notice">Preços e estoque são informados pela loja. Confirme as condições, a entrega e a política de troca antes de pagar.</p>
    </>
  );
}
