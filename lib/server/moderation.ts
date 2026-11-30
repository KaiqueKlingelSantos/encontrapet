import { audit, clientIp, HOUR, limit, requireAdmin, type Context } from "./context.ts";
import { HttpError, json, readJson } from "./http.ts";
import { validateReport } from "./validation.ts";

/** Canal de denúncia permanente: não exige conta, mas identifica quem notifica. */
export async function createReport(context: Context) {
  await limit(context, `report:${clientIp(context.request)}`, 5, HOUR);
  const result = validateReport(await readJson(context.request));
  if (!result.ok) throw new HttpError(400, result.error, result.field);
  const value = result.value;
  // O código pode ser de um anúncio de animal ou de um produto da vitrine.
  const exists = await context.env.DB.prepare("SELECT id FROM listings WHERE id = ? UNION ALL SELECT id FROM products WHERE id = ?")
    .bind(value.listingId, value.listingId)
    .first();
  if (!exists) throw new HttpError(404, "Anúncio não encontrado. Confira o link.", "listingId");
  const protocol = crypto.randomUUID().replaceAll("-", "").slice(0, 20);
  await context.env.DB.prepare("INSERT INTO reports (protocol, listing_id, reporter_name, reporter_email, reason, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(protocol, value.listingId, value.reporterName, value.reporterEmail, value.reason, value.details, context.now)
    .run();
  await audit(context, null, "report");
  return json({ protocol }, 201);
}

export async function reportStatus({ env }: Context, protocol: string) {
  const row = await env.DB.prepare("SELECT status, decision_note AS note, pending, created_at AS createdAt, decided_at AS decidedAt FROM reports WHERE protocol = ?").bind(protocol).first();
  if (!row) throw new HttpError(404, "Protocolo não encontrado.");
  return json(row);
}

export async function contest(context: Context, protocol: string) {
  await limit(context, `contest:${clientIp(context.request)}`, 5, HOUR);
  const { text } = await readJson(context.request);
  if (typeof text !== "string" || !text.trim() || text.length > 1000) throw new HttpError(400, "Explique a contestação em até 1000 caracteres.", "text");
  const result = await context.env.DB.prepare("UPDATE reports SET contest = ?, pending = 1 WHERE protocol = ? AND status <> 'open'").bind(text.trim(), protocol).run();
  if (!result.meta.changes) throw new HttpError(404, "Não há decisão para contestar neste protocolo.");
  await audit(context, null, "contest");
  return json({ ok: true });
}

export async function queue(context: Context) {
  await requireAdmin(context);
  const { results } = await context.env.DB.prepare(
    `SELECT r.protocol, r.listing_id AS listingId, r.reporter_name AS reporterName, r.reporter_email AS reporterEmail, r.reason, r.details,
            r.status, r.contest, r.created_at AS createdAt, COALESCE(l.name, pr.name) AS listingName, COALESCE(l.description, pr.description) AS listingDescription,
            COALESCE(l.photo_key, pr.photo_key) AS photoKey, l.owner_id AS ownerId
     FROM reports r LEFT JOIN listings l ON l.id = r.listing_id LEFT JOIN products pr ON pr.id = r.listing_id WHERE r.pending = 1 ORDER BY r.created_at LIMIT 100`,
  ).all();
  return json({ reports: results });
}

export async function decide(context: Context, protocol: string) {
  const admin = await requireAdmin(context);
  const { action, note } = await readJson(context.request);
  if (action !== "remove" && action !== "keep") throw new HttpError(400, "Ação inválida.");
  if (typeof note !== "string" || !note.trim() || note.length > 1000) throw new HttpError(400, "Escreva o fundamento da decisão.", "note");
  const db = context.env.DB;
  const report = await db.prepare("SELECT listing_id FROM reports WHERE protocol = ?").bind(protocol).first<{ listing_id: string }>();
  if (!report) throw new HttpError(404, "Protocolo não encontrado.");
  await db.prepare("UPDATE reports SET status = ?, decision_note = ?, decided_at = ?, pending = 0 WHERE protocol = ?")
    .bind(action === "remove" ? "removed" : "kept", note.trim(), context.now, protocol)
    .run();
  const [from, to] = action === "remove" ? ["active", "removed"] : ["removed", "active"];
  await db.prepare("UPDATE listings SET state = ? WHERE id = ? AND state = ?").bind(to, report.listing_id, from).run();
  if (action === "remove") {
    await db.prepare("UPDATE products SET state = 'removed', ended_at = ? WHERE id = ? AND ended_at IS NULL").bind(context.now, report.listing_id).run();
  } else {
    await db.prepare("UPDATE products SET state = 'active', ended_at = NULL WHERE id = ? AND state = 'removed'").bind(report.listing_id).run();
  }
  await audit(context, admin.id, `moderation:${action}`);
  return json({ ok: true });
}
