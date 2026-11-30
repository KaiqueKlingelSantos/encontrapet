import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "../../components/ui";
import { SITE } from "../../lib/site";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <Page narrow title="Termos de uso" intro="Versão de 30/11/2026.">
      <h2>O serviço</h2>
      <p>O EncontraPet, operado por {SITE.operatorName} ({SITE.operatorDocument}), divulga animais desaparecidos, avistados e para adoção, e mostra produtos de lojas parceiras. É gratuito para quem procura, ajuda, doa ou adota. A manutenção vem de patrocínios identificados como publicidade.</p>
      <h2>Quem pode usar</h2>
      <p>Para publicar, ver contatos ou enviar pistas é preciso ter 18 anos ou mais e uma conta.</p>
      <h2>Adoção</h2>
      <ul>
        <li>Somente doação gratuita de cães e gatos com 2 meses ou mais. É proibido vender ou cobrar taxas.</li>
        <li>Os anúncios passam por conferência e podem ser recusados com motivo informado. A aprovação não garante saúde, comportamento ou idoneidade de ninguém.</li>
        <li>As informações de saúde são declaradas por quem publica. O acordo de adoção é feito entre doador e adotante.</li>
      </ul>
      <h2>Lojas parceiras</h2>
      <p>A vitrine é publicidade paga pelas lojas. Cada loja é a responsável por seus produtos, preços, estoque, pagamento, entrega, trocas, garantia e atendimento ao consumidor. O EncontraPet não vende, não recebe pagamentos e não participa da compra. É proibido anunciar animais, medicamentos ou produtos ilegais.</p>
      <h2>Suas responsabilidades</h2>
      <ul>
        <li>Publicar informações verdadeiras e fotos que você tem direito de usar.</li>
        <li>Não vender animais, pedir pagamento para devolvê-los, assediar pessoas, coletar contatos em massa ou publicar conteúdo ilegal.</li>
        <li>Não expor endereço, documentos ou imagens de terceiros.</li>
        <li>Encerrar o alerta quando houver reencontro.</li>
      </ul>
      <h2>Inteligência artificial</h2>
      <p>A busca por foto sugere animais visualmente parecidos. Ela pode errar e não comprova identidade ou propriedade. Confirme antes de entregar um animal, de preferência em local público.</p>
      <h2>Limites do serviço</h2>
      <p>Não garantimos reencontros, não participamos das conversas entre usuários e não intermediamos pagamentos. Podem ocorrer interrupções. Nada aqui reduz direitos previstos no Código de Defesa do Consumidor ou em outras leis.</p>
      <h2>Moderação e denúncias</h2>
      <p>Qualquer pessoa pode usar o <Link href="/denunciar">canal de denúncia</Link>. A decisão é registrada com seu fundamento, pode ser consultada pelo protocolo e contestada. Podemos retirar conteúdo que viole a lei ou estes termos.</p>
      <h2>Publicidade</h2>
      <p>Anúncios são identificados como “Publicidade” e não influenciam os resultados da busca. O anunciante responde pelo que oferece.</p>
      <h2>Encerramento e mudanças</h2>
      <p>Você pode excluir sua conta a qualquer momento. Mudanças relevantes nestes termos exigirão novo aceite. Aplica-se a lei brasileira, respeitado o foro do domicílio do consumidor. Contato: {SITE.contactEmail}.</p>
    </Page>
  );
}
