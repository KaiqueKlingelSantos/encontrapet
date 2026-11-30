import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { PublishForm } from "./form";

export const metadata: Metadata = { title: "Publicar" };

export default function PublishPage() {
  return <Page narrow title="Publicar" intro="Desaparecido, avistado ou para adoção. Três passos: foto, animal e local."><PublishForm /></Page>;
}
