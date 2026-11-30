"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

export function LoginError() {
  // Lê o endereço só no navegador; no servidor nada é exibido (sem divergência na hidratação).
  const failed = useSyncExternalStore(noSubscription, () => new URLSearchParams(window.location.search).get("erro") === "login", () => false);
  if (!failed) return null;
  return <p className="error" role="alert">Não foi possível entrar com o Google. Tente novamente.</p>;
}
