import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { Admin } from "./admin";

export const metadata: Metadata = { title: "Administração", robots: { index: false } };

export default function AdminPage() {
  return <Page title="Administração"><Admin /></Page>;
}
