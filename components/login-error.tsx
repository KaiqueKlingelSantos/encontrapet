"use client";

import { useEffect, useState } from "react";

export function LoginError() {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(new URLSearchParams(window.location.search).get("erro") === "login"), []);
  if (!failed) return null;
  return <p className="error" role="alert">Não foi possível entrar com o Google. Tente novamente.</p>;
}
