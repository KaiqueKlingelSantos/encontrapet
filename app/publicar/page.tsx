import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { PublishForm } from "./form";

export const metadata: Metadata = { title: "Publicar alerta" };

export default function PublishPage() {
  return <Page narrow title="Publicar alerta" intro="Três passos: foto, animal e local."><PublishForm /></Page>;
}
