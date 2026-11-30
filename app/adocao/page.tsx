import type { Metadata } from "next";
import Link from "next/link";
import { Sponsors } from "../../components/sponsors";
import { Page } from "../../components/ui";
import { Browser } from "../animais/browser";

export const metadata: Metadata = { title: "Adoção", description: "Cães e gatos para adoção gratuita em Ourinhos e região." };

export default function AdoptionPage() {
  return (
    <Page title="Adoção" intro="Doação gratuita de cães e gatos. Cada anúncio é conferido antes de aparecer.">
      <div className="actions">
        <Link className="button" href="/publicar?tipo=adoption">Colocar um animal para adoção</Link>
        <Link href="/termo-adocao">Termo de adoção responsável</Link>
      </div>
      <Browser adoption />
      <Sponsors />
    </Page>
  );
}
