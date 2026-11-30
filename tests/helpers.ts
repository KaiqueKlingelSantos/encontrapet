import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { Db, Env, Statement } from "../lib/server/types.ts";

/** Adapta o SQLite do Node à interface do Cloudflare D1: as consultas rodam de verdade. */
export function testDb(): Db {
  const sqlite = new DatabaseSync(":memory:");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) sqlite.exec(readFileSync(new URL(file, dir), "utf8"));
  const statement = (sql: string, values: unknown[]): Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T>() => (sqlite.prepare(sql).get(...(values as never[])) as T | undefined) ?? null,
    all: async <T>() => ({ results: sqlite.prepare(sql).all(...(values as never[])) as T[] }),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...(values as never[])).changes) } }),
  });
  return { prepare: (sql) => statement(sql, []) };
}

/** JPEG mínimo; o último byte do scan serve para a IA falsa distinguir "fotos". */
export function jpeg(seed = 1, extra: number[] = []): Uint8Array {
  return new Uint8Array([0xff, 0xd8, ...extra, 0xff, 0xda, 0x00, 0x02, seed, 0xff, 0xd9]);
}

export function testEnv(overrides: Partial<Env> = {}): Env & { files: Map<string, Uint8Array> } {
  const files = new Map<string, Uint8Array>();
  return {
    files,
    DB: testDb(),
    BUCKET: {
      put: async (key, value) => { files.set(key, value); },
      get: async (key) => (files.has(key) ? { body: files.get(key)! } : null),
      delete: async (key) => { files.delete(key); },
    },
    // Substitui só o serviço externo: vetor depende do "seed" da foto.
    AI: {
      run: async (_model, input) => {
        const url = (input as { messages: { content: { image_url: { url: string } }[] }[] }).messages[0].content[0].image_url.url;
        const bytes = Buffer.from(url.split(",")[1], "base64");
        const seed = bytes[bytes.length - 3];
        return { data: [{ embedding: [Math.cos(seed / 10), Math.sin(seed / 10), 0] }] };
      },
    },
    SITE_URL: "https://encontrapet.test",
    SESSION_SECRET: "segredo-de-teste-com-pelo-menos-32-caracteres",
    GOOGLE_CLIENT_ID: "client-id",
    GOOGLE_CLIENT_SECRET: "client-secret",
    ADMIN_EMAILS: "admin@example.com",
    ...overrides,
  };
}
