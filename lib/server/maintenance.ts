import { DAY } from "./context.ts";
import { embedImage, encodeVector } from "./similarity.ts";
import type { Env } from "./types.ts";

/** Tarefa diária: aplica os prazos de guarda e analisa fotos que ficaram sem IA. */
export async function purge(env: Env, now: number) {
  const db = env.DB;
  await db.prepare("DELETE FROM access_logs WHERE at < ?").bind(now - 184 * DAY).run();
  // Anúncios publicitários (inclusive produtos) ficam guardados por 1 ano após saírem do ar.
  const limit = now - 366 * DAY;
  const expired = await db.prepare(
    "SELECT pr.id, pr.photo_key FROM products pr LEFT JOIN sponsors s ON s.id = pr.sponsor_id WHERE pr.ended_at < ? OR s.ends_at < ?",
  ).bind(limit, limit).all<{ id: string; photo_key: string }>();
  for (const row of expired.results) {
    await env.BUCKET.delete(row.photo_key);
    await db.prepare("DELETE FROM photos WHERE key = ?").bind(row.photo_key).run();
    await db.prepare("DELETE FROM products WHERE id = ?").bind(row.id).run();
  }
  await db.prepare("DELETE FROM sponsors WHERE ends_at < ?").bind(limit).run();
  await db.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(now - 2 * DAY).run();

  const orphans = await db.prepare(
    `SELECT key FROM photos WHERE created_at < ? AND NOT EXISTS (SELECT 1 FROM listings WHERE photo_key = photos.key)
     AND NOT EXISTS (SELECT 1 FROM products WHERE photo_key = photos.key) LIMIT 200`,
  ).bind(now - DAY).all<{ key: string }>();
  for (const { key } of orphans.results) {
    await env.BUCKET.delete(key);
    await db.prepare("DELETE FROM photos WHERE key = ?").bind(key).run();
  }

  const pending = await db.prepare("SELECT p.key FROM photos p JOIN listings l ON l.photo_key = p.key WHERE p.embedding IS NULL LIMIT 20").all<{ key: string }>();
  for (const { key } of pending.results) {
    const object = await env.BUCKET.get(key);
    if (!object) continue;
    const vector = await embedImage(env.AI, new Uint8Array(await new Response(object.body as BodyInit).arrayBuffer()));
    if (vector) await db.prepare("UPDATE photos SET embedding = ? WHERE key = ?").bind(encodeVector(vector), key).run();
  }
}
