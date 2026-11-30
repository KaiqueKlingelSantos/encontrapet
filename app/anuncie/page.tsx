import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { SITE } from "../../lib/site";

export const metadata: Metadata = { title: "Anuncie aqui", description: "Patrocine o EncontraPet e apoie os reencontros da cidade." };

export default function AdvertisePage() {
  return (
    <Page narrow title="Anuncie no EncontraPet" intro="Para pet shops, clínicas veterinárias e comércios que querem apoiar a causa animal na região.">
      <div className="panel">
        <h2>O que o patrocínio inclui</h2>
        <ul>
          <li>Nome, chamada e link do seu negócio na página inicial, nos alertas e na busca por foto.</li>
          <li>Para lojas com CNPJ: produtos com foto e preço na página Lojas parceiras, com pedido pelo WhatsApp da loja.</li>
          <li>Identificação clara como publicidade.</li>
          <li>Período combinado, com contagem de cliques informada a você.</li>
        </ul>
        <p>Não vendemos dados de usuários nem damos prioridade a alertas em troca de pagamento. Não aceitamos anúncios de venda de animais, de medicamentos ou de produtos proibidos. A venda é feita direto entre a loja e o cliente, sem pagamento pelo site.</p>
        <a className="button" href={`mailto:${SITE.contactEmail}?subject=Quero patrocinar o EncontraPet`}>Pedir proposta</a>
      </div>
    </Page>
  );
}
