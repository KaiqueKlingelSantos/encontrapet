import type { Metadata } from "next";
import { Sponsors } from "../../components/sponsors";
import { Page } from "../../components/ui";
import { Browser } from "./browser";

export const metadata: Metadata = { title: "Alertas", description: "Animais desaparecidos e avistados em Ourinhos e região." };

export default function AnimalsPage() {
  return <Page title="Alertas" intro="Filtre pelo que você lembra: espécie, porte, cor ou bairro."><Browser /><Sponsors /></Page>;
}
