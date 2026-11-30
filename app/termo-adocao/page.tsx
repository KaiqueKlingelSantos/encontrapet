import type { Metadata } from "next";
import { Page } from "../../components/ui";

export const metadata: Metadata = { title: "Termo de adoção responsável" };

const BLANK = "______________________________";

export default function AdoptionTermPage() {
  return (
    <Page narrow title="Termo de adoção responsável" intro="Modelo para imprimir (menu do navegador, opção Imprimir) e assinar em duas vias. O EncontraPet não é parte deste acordo.">
      <p><strong>Doador:</strong> {BLANK} — documento: {BLANK} — telefone: {BLANK}</p>
      <p><strong>Adotante (maior de 18 anos):</strong> {BLANK} — documento: {BLANK} — telefone: {BLANK} — endereço: {BLANK}</p>
      <p><strong>Animal:</strong> nome {BLANK} — espécie, cor e porte {BLANK} — idade {BLANK} — castrado: ( ) sim ( ) não — vacinas: {BLANK}</p>
      <h2>Compromissos do adotante</h2>
      <ul>
        <li>Oferecer alimento, água, abrigo, higiene e atendimento veterinário.</li>
        <li>Manter vacinas e vermífugos em dia e providenciar a castração, se ainda não feita, em prazo combinado: {BLANK}.</li>
        <li>Não abandonar, não maltratar, não manter acorrentado e não deixar solto na rua.</li>
        <li>Não vender o animal. Se não puder ficar com ele, avisar o doador antes de repassá-lo.</li>
        <li>Aceitar contato do doador para saber como o animal está.</li>
      </ul>
      <p>A doação é gratuita. Maus-tratos e abandono são crimes (Lei 9.605/1998, art. 32).</p>
      <p>Local e data: {BLANK}</p>
      <p>Assinatura do doador: {BLANK}</p>
      <p>Assinatura do adotante: {BLANK}</p>
    </Page>
  );
}
