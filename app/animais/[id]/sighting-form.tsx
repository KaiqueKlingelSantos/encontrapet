"use client";

import { useState } from "react";

export function SightingForm({ petName }: { petName: string }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  if (sent) return <div className="sighting-success"><span>✓</span><div><strong>Informação enviada</strong><p>A pessoa responsável receberá sua pista. Obrigado por ajudar.</p></div></div>;
  return (
    <div className="sighting-box">
      <button className="sighting-toggle" type="button" onClick={() => setOpen(!open)}><span>◎</span><div><strong>Você viu {petName}?</strong><p>Envie uma pista para a pessoa responsável.</p></div><b>{open ? "−" : "+"}</b></button>
      {open && <form className="sighting-fields" onSubmit={(event) => { event.preventDefault(); setSent(true); }}><label><span>Onde você viu?</span><input required placeholder="Rua, bairro ou ponto de referência" /></label><label><span>Conte o que aconteceu</span><textarea required rows={3} placeholder="Horário, direção em que o animal seguiu..." /></label><button className="button button-primary" type="submit">Enviar informação</button></form>}
    </div>
  );
}
