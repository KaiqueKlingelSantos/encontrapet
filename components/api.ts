"use client";

import { useEffect, useState } from "react";

export class ApiError extends Error {
  status: number;
  field?: string;
  constructor(message: string, status: number, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export async function api<T = { ok: true }>(path: string, options: { method?: string; body?: unknown; photo?: Blob } = {}): Promise<T> {
  const { method = "GET", body, photo } = options;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: photo ? { "content-type": "image/jpeg" } : body ? { "content-type": "application/json" } : undefined,
      body: photo ?? (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError("Sem conexão. Verifique a internet e tente novamente.", 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new ApiError(data?.error ?? "Não foi possível concluir. Tente novamente.", response.status, data?.field);
  return data as T;
}

/** Carrega dados da API; `reload` busca de novo. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ data?: T; error?: string; status?: number }>({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    api<T>(path).then(
      (data) => current && setState({ data }),
      (error: ApiError) => current && setState({ error: error.message, status: error.status }),
    );
    return () => { current = false; };
  }, [path, version]);
  return { ...state, reload: () => setVersion((value) => value + 1) };
}

export const message = (error: unknown) => (error instanceof Error ? error.message : "Ocorreu um erro inesperado.");
export { date } from "./format";

export type Me = { user: { name: string; email: string; termsAccepted: boolean } | null; admin: boolean };
export type Listing = {
  id: string; status: "lost" | "seen" | "adoption"; state: "active" | "resolved" | "removed" | "pending" | "rejected"; name: string; species: string; color: string;
  size: string; gender: string; neighborhood: string; city: string; reference: string; eventDate: string; description: string; photoUrl: string;
  age: string | null; neutered: string | null; vaccinated: string | null;
};
