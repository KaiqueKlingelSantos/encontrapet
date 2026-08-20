"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export function PublishForm({ signedIn, signInHref, defaultContactName }: { signedIn: boolean; signInHref: string; defaultContactName: string }) {
  const [step, setStep] = useState(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"lost" | "seen">("lost");

  function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signedIn) { setError("Entre na sua conta para publicar o alerta."); return; }
    setSubmitting(true); setError("");
    const data = new FormData(event.currentTarget);
    try {
      let imageKey = "";
      if (file) {
        const upload = new FormData(); upload.append("file", file);
        const uploadResponse = await fetch("/api/uploads", { method: "POST", body: upload });
        if (!uploadResponse.ok) throw new Error("Não foi possível enviar a foto.");
        imageKey = (await uploadResponse.json()).key;
      }
      const response = await fetch("/api/animais", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, imageKey, name: data.get("name"), species: data.get("species"), breed: data.get("breed"), color: data.get("color"), size: data.get("size"), gender: data.get("gender"), neighborhood: data.get("neighborhood"), city: data.get("city"), reference: data.get("reference"), eventDate: data.get("eventDate"), description: data.get("description"), contactName: data.get("contactName"), contactPhone: data.get("contactPhone") }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível publicar o alerta.");
      setCreatedId(payload.animal.id);
    } catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Ocorreu um erro inesperado."); }
    finally { setSubmitting(false); }
  }

  if (createdId) return <div className="publish-card publish-success"><div className="success-mark">✓</div><span className="kicker">ALERTA PUBLICADO</span><h2>A comunidade já pode ajudar.</h2><p>Seu anúncio foi registrado e agora aparece na rede do EncontraPet.</p><div><Link className="button button-primary" href="/animais">Ver alertas</Link><Link className="button button-secondary" href="/meus-anuncios">Acompanhar anúncio</Link></div></div>;

  return (
    <form className="publish-card" onSubmit={submit}>
      <div className="form-progress">{[1,2,3].map((number) => <button type="button" key={number} className={step >= number ? "active" : ""} onClick={() => number < step && setStep(number)}><span>{step > number ? "✓" : number}</span><b>{number === 1 ? "Alerta" : number === 2 ? "Animal" : "Local e contato"}</b></button>)}</div>

      {step === 1 && <div className="form-step"><span className="form-step-label">ETAPA 1 DE 3</span><h2>O que aconteceu?</h2><p>Escolha o tipo do alerta que deseja publicar.</p><div className="type-options"><label className={status === "lost" ? "selected lost-choice" : ""}><input type="radio" name="status" value="lost" checked={status === "lost"} onChange={() => setStatus("lost")} /><span className="choice-icon">⌖</span><strong>Meu animal desapareceu</strong><small>Quero divulgar e receber pistas.</small></label><label className={status === "seen" ? "selected seen-choice" : ""}><input type="radio" name="status" value="seen" checked={status === "seen"} onChange={() => setStatus("seen")} /><span className="choice-icon">◎</span><strong>Encontrei ou avistei</strong><small>Quero ajudar a localizar a família.</small></label></div><div className="step-actions"><button className="button button-primary" type="button" onClick={() => setStep(2)}>Continuar →</button></div></div>}

      {step === 2 && <div className="form-step"><span className="form-step-label">ETAPA 2 DE 3</span><h2>Conte sobre o animal</h2><p>Preencha o que souber. Campos marcados são obrigatórios.</p><div className="upload-field"><label>{preview ? <img src={preview} alt="Prévia da foto selecionada" /> : <span>▧</span>}<div><strong>{file ? file.name : "Adicionar uma foto"}</strong><small>JPG, PNG ou WebP · até 5 MB</small></div><input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectFile} /></label></div><div className="form-grid"><label><span>Nome</span><input name="name" required placeholder={status === "lost" ? "Ex.: Thor" : "Se souber"} /></label><label><span>Espécie *</span><select name="species" required defaultValue=""><option value="" disabled>Selecione</option><option>Cachorro</option><option>Gato</option></select></label><label><span>Raça</span><input name="breed" placeholder="Ex.: SRD" /></label><label><span>Cor *</span><input name="color" required placeholder="Ex.: caramelo" /></label><label><span>Porte *</span><select name="size" required defaultValue=""><option value="" disabled>Selecione</option><option>Pequeno</option><option>Médio</option><option>Grande</option></select></label><label><span>Sexo</span><select name="gender" defaultValue="Não informado"><option>Macho</option><option>Fêmea</option><option>Não informado</option></select></label><label className="field-full"><span>Características e comportamento *</span><textarea name="description" required rows={4} placeholder="Coleira, manchas, temperamento, condição de saúde..." /></label></div><div className="step-actions"><button className="button button-secondary" type="button" onClick={() => setStep(1)}>← Voltar</button><button className="button button-primary" type="button" onClick={() => setStep(3)}>Continuar →</button></div></div>}

      {step === 3 && <div className="form-step"><span className="form-step-label">ETAPA 3 DE 3</span><h2>Onde e quando?</h2><p>Informe a região e como as pessoas podem entrar em contato.</p><div className="form-grid"><label><span>Cidade *</span><input name="city" defaultValue="Ourinhos" required /></label><label><span>Bairro *</span><input name="neighborhood" required placeholder="Ex.: Centro" /></label><label className="field-full"><span>Ponto de referência *</span><input name="reference" required placeholder="Ex.: próximo ao terminal urbano" /></label><label><span>Data *</span><input name="eventDate" type="date" required /></label><label><span>Seu nome *</span><input name="contactName" defaultValue={defaultContactName} required /></label><label className="field-full"><span>Telefone/WhatsApp *</span><input name="contactPhone" inputMode="tel" required placeholder="(14) 99999-9999" /></label></div>{!signedIn && <div className="signin-warning"><span>!</span><p>Para evitar anúncios falsos, é preciso <Link href={signInHref}>entrar na sua conta</Link> antes de publicar.</p></div>}{error && <p className="form-error" role="alert">{error}</p>}<div className="step-actions"><button className="button button-secondary" type="button" onClick={() => setStep(2)}>← Voltar</button><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Publicando..." : "Publicar alerta"}</button></div></div>}
    </form>
  );
}
