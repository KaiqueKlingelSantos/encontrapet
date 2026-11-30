import { DAY } from "./context.ts";
import { embedImage, encodeVector } from "./similarity.ts";
import type { Env } from "./types.ts";

/** Tarefa diária: aplica os prazos de guarda e analisa fotos que ficaram sem IA. */
export async function purge(env: Env, now: number) {
  const db = env.DB;
  await db.prepare("DELETE FROM access_logs WHERE at < ?").bind(now - 184 * DAY).run();
  await db.prepare("DELETE FROM sponsors WHERE ends_at < ?").bind(now - 366 * DAY).run();
  await db.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(now - 2 * DAY).run();

  const orphans = await db.prepare(
    "SELECT key FROM photos WHERE created_at < ? AND NOT EXISTS (SELECT 1 FROM listings WHERE photo_key = photos.key) LIMIT 200",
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
