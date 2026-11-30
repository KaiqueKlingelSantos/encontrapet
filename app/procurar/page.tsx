import type { Metadata } from "next";
import { Sponsors } from "../../components/sponsors";
import { Page } from "../../components/ui";
import { PhotoSearch } from "./search";

export const metadata: Metadata = { title: "Buscar por foto", description: "Fotografe um animal e veja alertas parecidos." };

export default function SearchPage() {
  return (
    <Page narrow title="Buscar por foto" intro="A foto é usada só nesta comparação e não é guardada.">
      <PhotoSearch /><Sponsors />
    </Page>
  );
}
