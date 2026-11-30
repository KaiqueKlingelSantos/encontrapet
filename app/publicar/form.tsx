"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, message, ApiError } from "../../components/api";
import { PhotoInput } from "../../components/camera";
import { MemberGate } from "../../components/gate";
import { Matches } from "../../components/matches";

const STEPS = ["Foto", "Animal", "Local e contato"];
const STEP_OF: Record<string, number> = { photoKey: 0, status: 0, name: 1, species: 1, color: 1, size: 1, gender: 1, age: 1, neutered: 1, vaccinated: 1, description: 1 };
type Kind = "lost" | "seen" | "adoption";

export function PublishForm() {
  return (
    <MemberGate returnTo="/publicar" reason="Entre para publicar. Assim cada alerta fica ligado a uma pessoa responsável.">
      <Form />
    </MemberGate>
  );
}

function Form() {
  const form = useRef<HTMLFormElement>(null);
  const uploaded = useRef<{ photo: Blob; key: string } | null>(null);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Kind>("lost");
  const adoption = status === "adoption";
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: string; species: string } | null>(null);

  // Tipo vindo do link (ex.: /publicar?tipo=adoption); só pode ser lido após a hidratação.
  useEffect(() => {
    const kind = new URLSearchParams(window.location.search).get("tipo");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o endereço só existe no navegador
    if (kind === "seen" || kind === "adoption") setStatus(kind);
  }, []);

  /** Valida só os campos do passo atual. Todos os passos continuam na tela (ocultos). */
  function next() {
    if (step === 0 && !photo) { setError("Adicione uma foto do animal."); return; }
    const fields = form.current!.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] :is(input, select, textarea)`);
    if (![...fields].every((field) => field.reportValidity())) return;
    setError(""); setStep(step + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < STEPS.length - 1) { next(); return; }
    if (![...form.current!.elements].every((field) => (field as HTMLInputElement).reportValidity?.() ?? true)) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError("");
    try {
      if (uploaded.current?.photo !== photo) {
        const { key } = await api<{ key: string }>("/api/photos", { method: "POST", photo: photo! });
        uploaded.current = { photo: photo!, key };
      }
      const { id } = await api<{ id: string }>("/api/listings", { method: "POST", body: { ...values, status, photoKey: uploaded.current.key } });
      setDone({ id, species: String(values.species) });
    } catch (problem) {
      setError(message(problem));
      if (problem instanceof ApiError && problem.field) {
        if (problem.field === "photoKey") uploaded.current = null;
        setStep(STEP_OF[problem.field] ?? 2);
      }
    } finally { setBusy(false); }
  }

  if (done && adoption) {
    return (
      <div className="success" role="status">
        <strong>Enviado para análise!</strong> O animal aparece na página de adoção depois da aprovação. Acompanhe em Minha conta.
        <div className="actions"><Link className="button" href="/meus-anuncios">Minha conta</Link></div>
      </div>
    );
  }

  if (done) {
    return (
      <div>
        <div className="success" role="status">
          <strong>Alerta publicado!</strong> Agora compartilhe o link.
          <div className="actions"><Link className="button" href={`/animais/${done.id}`}>Ver e compartilhar</Link><Link className="button ghost" href="/meus-anuncios">Meus anúncios</Link></div>
        </div>
        <Matches photo={photo!} species={done.species} looking={status === "lost" ? "seen" : "lost"} />
      </div>
    );
  }

  return (
    <form ref={form} className="panel" onSubmit={submit} noValidate>
      <ol className="progress">{STEPS.map((label, index) => <li key={label} aria-current={index === step ? "step" : undefined}>{index + 1}. {label}</li>)}</ol>

      <div data-step="0" hidden={step !== 0}>
        <fieldset className="segmented">
          <legend>O que aconteceu?</legend>
          {([["lost", "Meu animal sumiu"], ["seen", "Vi ou encontrei"], ["adoption", "Quero doar (adoção)"]] as const).map(([value, label]) => (
            <label key={value}><input type="radio" checked={status === value} onChange={() => setStatus(value)} name="tipo" />{label}</label>
          ))}
        </fieldset>
        <PhotoInput active={step === 0} onPhoto={(value) => { setPhoto(value); setError(""); }} />
      </div>

      <div data-step="1" hidden={step !== 1} className="grid">
        <label>Nome {status === "seen" && "(se souber)"}<input name="name" maxLength={60} /></label>
        <label>Espécie<select name="species" required defaultValue=""><option value="" disabled>Selecione</option><option>Cachorro</option><option>Gato</option></select></label>
        <label>Cor<input name="color" required maxLength={60} placeholder="Ex.: caramelo e branco" /></label>
        <label>Porte<select name="size" required defaultValue=""><option value="" disabled>Selecione</option><option>Pequeno</option><option>Médio</option><option>Grande</option></select></label>
        <label>Sexo<select name="gender" defaultValue="Não informado"><option>Macho</option><option>Fêmea</option><option>Não informado</option></select></label>
        {adoption && (
          <>
            <label>Idade<select name="age" required defaultValue=""><option value="" disabled>Selecione</option><option>2 a 6 meses</option><option>6 a 12 meses</option><option>1 a 7 anos</option><option>Mais de 7 anos</option></select></label>
            <label>Castrado<select name="neutered" required defaultValue=""><option value="" disabled>Selecione</option><option>Sim</option><option>Não</option><option>Não informado</option></select></label>
            <label>Vacinado<select name="vaccinated" required defaultValue=""><option value="" disabled>Selecione</option><option>Sim</option><option>Parcialmente</option><option>Não</option><option>Não informado</option></select></label>
          </>
        )}
        <label className="full">Características<textarea name="description" required maxLength={1000} rows={4} placeholder={adoption ? "Temperamento, convivência com crianças e outros animais, cuidados…" : "Coleira, manchas, comportamento…"} /></label>
      </div>

      <div data-step="2" hidden={step !== 2} className="grid">
        <label>Cidade<input name="city" required maxLength={80} defaultValue="Ourinhos" /></label>
        <label>Bairro<input name="neighborhood" required maxLength={80} /></label>
        {!adoption && (
          <>
            <label className="full">Ponto de referência (não informe seu endereço)<input name="reference" required maxLength={160} /></label>
            <label>Data<input name="eventDate" type="date" required /></label>
          </>
        )}
        <label>Seu nome<input name="contactName" required maxLength={80} /></label>
        <label className="full">WhatsApp com DDD<input name="contactPhone" required inputMode="tel" maxLength={30} placeholder="(14) 99999-9999" /></label>
        <p className="full muted">Seu telefone não aparece na página: só é mostrado a quem entra na conta e pede o contato.</p>
        {adoption && (
          <label className="check full"><input type="checkbox" name="donation" required /> <span>É uma doação gratuita, sem cobrar nenhum valor, e entregarei o animal só a um adulto, de preferência com o <Link href="/termo-adocao" target="_blank">termo de adoção</Link> assinado.</span></label>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        {step > 0 && <button type="button" className="button ghost" onClick={() => setStep(step - 1)}>Voltar</button>}
        <button type="submit" className="button" disabled={busy}>{step < 2 ? "Continuar" : busy ? "Enviando…" : adoption ? "Enviar para análise" : "Publicar alerta"}</button>
      </div>
    </form>
  );
}
