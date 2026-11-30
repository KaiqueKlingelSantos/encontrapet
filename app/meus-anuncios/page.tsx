import type { Metadata } from "next";
import { Page } from "../../components/ui";
import { Account } from "./account";

export const metadata: Metadata = { title: "Minha conta" };

export default function AccountPage() {
  return <Page title="Minha conta"><Account /></Page>;
}
