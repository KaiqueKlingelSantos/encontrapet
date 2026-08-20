import type { Metadata } from "next";
import { Footer, Header } from "../ui";
import { PetBrowser } from "./pet-browser";

export const metadata: Metadata = {
  title: "Encontrar animais",
  description: "Consulte alertas de animais desaparecidos e avistados em Ourinhos e região.",
};

export default function AnimalsPage() {
  return (
    <main>
      <Header />
      <section className="listing-hero">
        <div className="container listing-hero-inner">
          <div><span className="kicker">ARQUIVO LOCAL / 006 FICHAS</span><h1>Procure pelo que você lembra.</h1><p>Cor, porte, bairro ou horário. Cada detalhe reduz a distância até o reencontro.</p></div>
          <div className="listing-hero-mark" aria-hidden="true">EP<br />06</div>
        </div>
      </section>
      <PetBrowser />
      <Footer />
    </main>
  );
}
