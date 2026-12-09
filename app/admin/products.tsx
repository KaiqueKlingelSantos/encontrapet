"use client";

import { useState, type FormEvent } from "react";
import { api, message, useApi } from "../../components/api";
import { PhotoInput } from "../../components/camera";
import { money } from "../../components/format";

type Product = { id: string; name: string; priceCents: number; clicks: number; state: string; endedAt: number | null; store: string; storeEndsAt: number };

export function Products({ stores }: { stores: { id: string; name: string }[] }) {
  const { data, reload } = useApi<{ products: Product[] }>("/api/admin/products");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [now] = useState(() => Date.now());

  async function run(task: () => Promise<void>) {
    setBusy(true); setFailure("");
    try { await task(); reload(); } catch (problem) { setFailure(message(problem)); } finally { setBusy(false); }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (!photo) { setFailure("Adicione a foto do produto."); return; }
    run(async () => {
      const { key } = await api<{ key: string }>("/api/photos", { method: "POST", photo });
      await api("/api/admin/products", { method: "POST", body: { ...values, photoKey: key } });
      form.reset(); setPhoto(null); setRound((value) => value + 1);
    });
  }

  return (
    <>
      <h2>Produtos na vitrine</h2>
      <p className="muted">Só para patrocínios ativos com CNPJ, WhatsApp e endereço. Não anuncie animais, medicamentos ou produtos proibidos.</p>
      <form className="panel" onSubmit={add}>
        <label>Loja<select name="sponsorId" required defaultValue=""><option value="" disabled>Selecione</option>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label>
        <label>Produto<input name="name" required maxLength={80} /></label>
        <label>Descrição<input name="description" required maxLength={300} /></label>
        <label>Preço em reais<input name="price" required inputMode="decimal" placeholder="19,90" /></label>
        <PhotoInput key={round} onPhoto={setPhoto} />
        {failure && <p className="error" role="alert">{failure}</p>}
        <button className="button" disabled={busy}>{busy ? "Enviando…" : "Adicionar produto"}</button>
      </form>
      {data?.products.map((product) => {
        const live = product.state === "active" && !product.endedAt && product.storeEndsAt > now;
        return (
          <div key={product.id} className="panel">
            <p><strong>{product.name}</strong> · {product.store} · {money(product.priceCents)} · {product.clicks} clique(s) · {live ? "no ar" : "fora do ar"}</p>
            {live && <button type="button" className="button ghost" disabled={busy} onClick={() => run(async () => { await api(`/api/admin/products/${product.id}/end`, { method: "POST" }); })}>Retirar da vitrine</button>}
          </div>
        );
      })}
    </>
  );
}
