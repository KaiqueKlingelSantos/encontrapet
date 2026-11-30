import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { Shops } from "./shops";

export const metadata: Metadata = { title: "Lojas parceiras", description: "Produtos e brinquedos para pets em lojas parceiras da região." };

export default function ShopsPage() {
  return (
    <Page title="Lojas parceiras" intro="Produtos de lojas da região. A venda, o pagamento, a entrega e as trocas são feitos direto com cada loja.">
      <Shops />
    </Page>
  );
}
