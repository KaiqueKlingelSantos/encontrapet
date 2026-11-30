import { endSession } from "./auth.ts";
import { audit, requireUser, type Context } from "./context.ts";
import { json } from "./http.ts";
import { erase } from "./listings.ts";

/** Acesso aos próprios dados (LGPD, art. 18). */
export async function exportData(context: Context) {
  const user = await requireUser(context);
  const db = context.env.DB;
  const query = async (sql: string, value: string) => (await db.prepare(sql).bind(value).all()).results;
  await audit(context, user.id, "account:export");
  return json({
    user: await db.prepare("SELECT email, name, created_at, terms_version, terms_accepted_at FROM users WHERE id = ?").bind(user.id).first(),
    listings: await query("SELECT * FROM listings WHERE owner_id = ?", user.id),
    sightingsSent: await query("SELECT listing_id, place, message, phone, created_at FROM sightings WHERE sender_id = ?", user.id),
    reportsSent: await query("SELECT protocol, listing_id, reason, details, status, created_at FROM reports WHERE reporter_email = ?", user.email),
    accessLogs: await query("SELECT action, ip, port, at FROM access_logs WHERE user_id = ?", user.id),
  });
}

/** Exclui a conta. Registros de acesso e denúncias ficam pelo prazo legal. */
export async function deleteAccount(context: Context) {
  const user = await requireUser(context);
  const db = context.env.DB;
  await audit(context, user.id, "account:delete");
  const { results } = await db.prepare("SELECT id, photo_key FROM listings WHERE owner_id = ?").bind(user.id).all<{ id: string; photo_key: string }>();
  for (const row of results) await erase(context.env, row);
  // Fotos de produtos pertencem ao anúncio da loja e seguem o prazo de guarda dele.
  const mine = "owner_id = ? AND NOT EXISTS (SELECT 1 FROM products WHERE photo_key = photos.key)";
  const orphans = await db.prepare(`SELECT key FROM photos WHERE ${mine}`).bind(user.id).all<{ key: string }>();
  for (const photo of orphans.results) await context.env.BUCKET.delete(photo.key);
  await db.prepare(`DELETE FROM photos WHERE ${mine}`).bind(user.id).run();
  await db.prepare("DELETE FROM sightings WHERE sender_id = ?").bind(user.id).run();
  await db.prepare("DELETE FROM users WHERE id = ?").bind(user.id).run();
  return endSession(context, json({ ok: true }));
}
