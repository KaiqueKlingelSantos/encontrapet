export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}

/** Subconjunto do Cloudflare D1 usado pela aplicação. */
export interface Db {
  prepare(sql: string): Statement;
}

export interface Bucket {
  put(key: string, value: Uint8Array, options?: { httpMetadata?: { contentType: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream | Uint8Array } | null>;
  delete(key: string): Promise<void>;
}

export interface Ai {
  run(model: string, input: unknown): Promise<unknown>;
}

export interface Env {
  DB: Db;
  BUCKET: Bucket;
  AI: Ai;
  SITE_URL: string;
  SESSION_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  /** E-mails de administradores, separados por vírgula. */
  ADMIN_EMAILS: string;
  /** Envio de avisos por e-mail (opcional; sem eles, nada é enviado). */
  RESEND_API_KEY?: string;
  /** Remetente verificado no Resend, ex.: "EncontraPet <avisos@seudominio.com.br>". */
  MAIL_FROM?: string;
  /** Token do Cloudflare Web Analytics (opcional; público, aparece na página). */
  CF_BEACON_TOKEN?: string;
}
