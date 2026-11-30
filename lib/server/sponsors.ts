import { audit, requireAdmin, type Context } from "./context.ts";
import { HttpError, json, readJson } from "./http.ts";
import { validateSponsor } from "./validation.ts";

export async function active({ env, now }: Context) {
  const { results } = await env.DB.prepare("SELECT id, name, tagline FROM sponsors WHERE starts_at <= ? AND ends_at > ? ORDER BY RANDOM() LIMIT 3").bind(now, now).all();
  return json({ sponsors: results });
}

export async function visit({ env, now }: Context, id: string) {
  const row = await env.DB.prepare("UPDATE sponsors SET clicks = clicks + 1 WHERE id = ? AND starts_at <= ? AND ends_at > ? RETURNING url").bind(id, now, now).first<{ url: string }>();
  if (!row) throw new HttpError(404, "Anúncio publicitário encerrado.");
  return new Response(null, { status: 302, headers: { location: row.url, "cache-control": "no-store" } });
}

export async function all(context: Context) {
  await requireAdmin(context);
  const { results } = await context.env.DB.prepare(
    "SELECT id, name, tagline, url, advertiser_document AS advertiserDocument, advertiser_contact AS advertiserContact, whatsapp, address, starts_at AS startsAt, ends_at AS endsAt, clicks FROM sponsors ORDER BY created_at DESC",
  ).all();
  return json({ sponsors: results });
}

export async function create(context: Context) {
  const admin = await requireAdmin(context);
  const result = validateSponsor(await readJson(context.request), context.now);
  if (!result.ok) throw new HttpError(400, result.error, result.field);
  const value = result.value;
  const id = crypto.randomUUID().slice(0, 8);
  await context.env.DB.prepare("INSERT INTO sponsors (id, name, tagline, url, advertiser_document, advertiser_contact, starts_at, ends_at, created_at, whatsapp, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, value.name, value.tagline, value.url, value.advertiserDocument, value.advertiserContact, value.startsAt, value.endsAt, context.now, value.whatsapp, value.address)
    .run();
  await audit(context, admin.id, "sponsor:create");
  return json({ id }, 201);
}

export async function end(context: Context, id: string) {
  const admin = await requireAdmin(context);
  const result = await context.env.DB.prepare("UPDATE sponsors SET ends_at = ? WHERE id = ? AND ends_at > ?").bind(context.now, id, context.now).run();
  if (!result.meta.changes) throw new HttpError(404, "Patrocínio não está ativo.");
  await audit(context, admin.id, "sponsor:end");
  return json({ ok: true });
}
