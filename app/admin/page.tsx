import type { Metadata } from "next";
import { MemberGate } from "../../components/gate";
import { Page } from "../../components/ui";
import { Admin } from "./admin";

export const metadata: Metadata = { title: "Administração", robots: { index: false } };

export default function AdminPage() {
  return (
    <Page title="Administração">
      {/* Enviar fotos de produtos exige o aceite dos termos, também para quem administra. */}
      <MemberGate returnTo="/admin" reason="Entre com a conta de administração."><Admin /></MemberGate>
    </Page>
  );
}
