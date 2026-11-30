import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { Report } from "./report";

export const metadata: Metadata = { title: "Denunciar conteúdo" };

export default function ReportPage() {
  return <Page narrow title="Denunciar conteúdo" intro="Canal para avisar sobre golpes, anúncios falsos, uso indevido de dados ou conteúdo ilegal. Você recebe um protocolo para acompanhar a decisão."><Report /></Page>;
}
