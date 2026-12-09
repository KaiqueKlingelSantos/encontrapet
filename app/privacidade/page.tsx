import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { SITE } from "../../lib/site";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacyPage() {
  return (
    <Page narrow title="Política de privacidade" intro="Versão de 30/11/2026. Segue a Lei Geral de Proteção de Dados (Lei 13.709/2018) e o Marco Civil da Internet (Lei 12.965/2014).">
      <h2>Quem é o responsável</h2>
      <p>{SITE.operatorName}, {SITE.operatorDocument}, {SITE.operatorAddress}. Canal para assuntos de dados pessoais: {SITE.contactEmail}. Representante legal: {SITE.representative}.</p>
      <h2>Quais dados usamos e por quê</h2>
      <ul>
        <li><strong>Conta:</strong> nome, e-mail e identificador do Google, para identificar quem publica (execução do serviço).</li>
        <li><strong>Alertas:</strong> foto, dados do animal, bairro, referência, nome e telefone de contato, para ajudar no reencontro (execução do serviço). A foto e os dados do animal são públicos. O telefone só é mostrado a usuários conectados que pedem o contato.</li>
        <li><strong>Adoção:</strong> dados do animal e do responsável, conferidos pela administração antes de publicar; o telefone segue a mesma proteção dos alertas.</li>
        <li><strong>Lojas parceiras:</strong> nome, CNPJ, endereço e WhatsApp comercial aparecem na vitrine; contamos quantos cliques cada produto recebe, sem identificar quem clicou.</li>
        <li><strong>Pistas:</strong> local, mensagem, seu nome e, se quiser, telefone, entregues a quem publicou o alerta.</li>
        <li><strong>Denúncias:</strong> nome, e-mail e relato, para analisar e responder (obrigação legal).</li>
        <li><strong>Registros de acesso:</strong> endereço IP, porta, data, hora e ação, guardados por 6 meses (obrigação legal).</li>
        <li><strong>Segurança:</strong> contadores temporários por IP ou conta para impedir abuso (legítimo interesse).</li>
        <li><strong>Anunciantes:</strong> CPF ou CNPJ, contato e dados do anúncio, guardados por 1 ano após o fim (obrigação legal).</li>
      </ul>
      <h2>Fotos e inteligência artificial</h2>
      <p>As fotos são reduzidas no seu aparelho e têm os metadados de localização removidos. Um modelo de inteligência artificial transforma a imagem em números que permitem comparar aparências. A foto enviada apenas para busca não é guardada. A IA não identifica pessoas: evite fotos com rostos, documentos ou placas. O resultado é uma sugestão e nenhuma decisão sobre você é tomada automaticamente.</p>
      <h2>Com quem compartilhamos</h2>
      <p>Cloudflare (hospedagem, banco de dados, armazenamento, cópias de segurança, análise das fotos e estatísticas de visitas sem cookies), Google (login) e Resend (envio dos e-mails de aviso sobre denúncias e anúncios, com nome, e-mail e o conteúdo do aviso). Esses fornecedores podem tratar dados fora do Brasil, com as salvaguardas exigidas pela LGPD. Autoridades recebem dados quando a lei ou ordem judicial exigir. Não vendemos dados pessoais.</p>
      <h2>Por quanto tempo</h2>
      <p>Alertas e fotos ficam até você excluí-los. Alertas encerrados deixam de ser públicos. Fotos enviadas e não publicadas são apagadas em até dois dias. Cópias de segurança do banco de dados são guardadas por até 30 dias. Denúncias são mantidas enquanto necessárias para defesa de direitos.</p>
      <h2>Seus direitos</h2>
      <p>Você pode confirmar o tratamento, acessar, corrigir, portar e excluir dados, pedir informações sobre compartilhamento e revogar consentimentos (art. 18 da LGPD). Em <strong>Minha conta</strong> é possível baixar e excluir seus dados. Para outros pedidos, escreva ao canal acima. Você também pode reclamar à Agência Nacional de Proteção de Dados (ANPD).</p>
      <h2>Cookies</h2>
      <p>Usamos somente cookies necessários para o login. Não há cookies de publicidade ou rastreamento.</p>
      <h2>Crianças e adolescentes</h2>
      <p>Contas são permitidas apenas para maiores de 18 anos.</p>
    </Page>
  );
}
