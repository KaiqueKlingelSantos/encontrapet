import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { handle } from "../lib/server/router.ts";
import { signToken } from "../lib/server/session.ts";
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

export const START = Date.parse("2026-11-30T15:00:00Z");
export const DAY = 86_400_000;

type Options = { as?: string; body?: unknown; raw?: Uint8Array; origin?: string | null; headers?: Record<string, string> };

export type Mail = { to: string[]; subject: string; text: string };

/** `mailStatus` simula a resposta do provedor de e-mail. */
export function app(overrides: Partial<Env> = {}, mailStatus = 200) {
  const env = testEnv(overrides);
  let now = START;
  const outbox: Mail[] = [];
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url !== "https://api.resend.com/emails") throw new Error(`Rede bloqueada nos testes: ${url}`);
    const body = JSON.parse(String(init?.body));
    outbox.push({ to: body.to, subject: body.subject, text: body.text });
    return new Response("{}", { status: mailStatus });
  };
  const call = async (method: string, path: string, options: Options = {}) => {
    const headers = new Headers({ "cf-connecting-ip": `10.0.0.${(options.as ?? "anon").length}`, ...options.headers });
    if (options.origin !== null && method !== "GET") headers.set("origin", options.origin ?? env.SITE_URL);
    if (options.as) headers.set("cookie", `ep_session=${await signToken({ sub: options.as }, env.SESSION_SECRET, DAY, now)}`);
    let body: BodyInit | undefined;
    if (options.raw) { body = options.raw as Uint8Array<ArrayBuffer>; headers.set("content-type", "image/jpeg"); }
    else if (options.body) { body = JSON.stringify(options.body); headers.set("content-type", "application/json"); }
    const response = await handle(new Request(env.SITE_URL + path, { method, headers, body }), env, { now: () => now, fetch: fakeFetch });
    const type = response.headers.get("content-type") ?? "";
    return { status: response.status, headers: response.headers, data: type.includes("json") ? await response.json() as any : null };
  };
  /** Resposta crua, para conteúdo que não é JSON (robots.txt, sitemap.xml). */
  const raw = (path: string) => handle(new Request(env.SITE_URL + path), env, { now: () => now, fetch: fakeFetch });
  const user = async (id: string, email = `${id}@example.com`, accept = true) => {
    await env.DB.prepare("INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?)").bind(id, email, `Pessoa ${id}`, now).run();
    if (accept) assert.equal((await call("POST", "/api/terms", { as: id, body: { accept: true, adult: true } })).status, 200);
  };
  const publish = async (as: string, changes: Record<string, unknown> = {}, seed = 1) => {
    const photo = await call("POST", "/api/photos", { as, raw: jpeg(seed) });
    assert.equal(photo.status, 201, JSON.stringify(photo.data));
    const created = await call("POST", "/api/listings", { as, body: { status: "lost", name: "Thor", species: "Cachorro", color: "Caramelo", size: "Médio", gender: "Macho", neighborhood: "Centro", city: "Ourinhos", reference: "Praça", eventDate: "2026-11-29", description: "Coleira azul", contactName: "Ana", contactPhone: "14999998888", photoKey: photo.data.key, ...changes } });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    return { id: created.data.id as string, photoKey: photo.data.key as string };
  };
  return { env, outbox, raw, call, user, publish, advance: (ms: number) => { now += ms; }, time: () => now };
}
