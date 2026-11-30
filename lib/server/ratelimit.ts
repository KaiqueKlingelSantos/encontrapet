import type { Db } from "./types.ts";

/** Conta o uso em janelas fixas, de forma atômica. Devolve false quando passa do limite. */
export async function allow(db: Db, key: string, limit: number, windowMs: number, now: number): Promise<boolean> {
  const expired = now - windowMs;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN window_start <= ? THEN 1 ELSE count + 1 END,
         window_start = CASE WHEN window_start <= ? THEN ? ELSE window_start END
       RETURNING count`,
    )
    .bind(key, now, expired, expired, now)
    .first<{ count: number }>();
  return (row?.count ?? 1) <= limit;
}
