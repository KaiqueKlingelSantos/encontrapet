import { audit, requireAdmin, type Context } from "./context.ts";
import { HttpError, json, readJson } from "./http.ts";
import { publicListing } from "./listings.ts";

type Pending = Parameters<typeof publicListing>[0] & { contact_name: string; contact_phone: string; owner_email: string | null };

/** Fila de adoções aguardando conferência. */
export async function queue(context: Context) {
  await requireAdmin(context);
  const { results } = await context.env.DB.prepare(
    `SELECT l.*, u.email AS owner_email FROM listings l LEFT JOIN users u ON u.id = l.owner_id
     WHERE l.status = 'adoption' AND l.state = 'pending' ORDER BY l.created_at LIMIT 100`,
  ).all<Pending>();
  return json({
    adoptions: results.map((row) => ({ ...publicListing(row), contactName: row.contact_name, contactPhone: row.contact_phone, ownerEmail: row.owner_email })),
  });
}

export async function review(context: Context, id: string) {
  const admin = await requireAdmin(context);
  const { action, note } = await readJson(context.request);
  if (action !== "approve" && action !== "reject") throw new HttpError(400, "Ação inválida.");
  const reason = typeof note === "string" ? note.trim() : "";
  if (action === "reject" && (!reason || reason.length > 500)) throw new HttpError(400, "Explique o motivo da recusa (até 500 caracteres).", "note");
  const result = await context.env.DB.prepare("UPDATE listings SET state = ?, review_note = ? WHERE id = ? AND status = 'adoption' AND state = 'pending'")
    .bind(action === "approve" ? "active" : "rejected", action === "reject" ? reason : null, id)
    .run();
  if (!result.meta.changes) throw new HttpError(404, "Este anúncio não está aguardando análise.");
  await audit(context, admin.id, `adoption:${action}`);
  return json({ ok: true });
}
