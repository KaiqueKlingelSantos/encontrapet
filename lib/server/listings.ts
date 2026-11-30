import { audit, DAY, HOUR, limit, requireMember, requireUser, currentUser, clientIp, isAdmin, type Context } from "./context.ts";
import { HttpError, json, readJson } from "./http.ts";
import { MAX_PHOTO_BYTES, sanitizeJpeg } from "./images.ts";
import { decodeVector, embedImage, encodeVector, rank } from "./similarity.ts";
import type { Db, Env } from "./types.ts";
import { adminEmails, link, sendMail } from "./mail.ts";
import { LIVE_PRODUCT } from "./shops.ts";
import { LISTING_STATUSES, PHOTO_KEY, SPECIES, STATUSES, SIZES, validateListing, validateSighting } from "./validation.ts";

type Row = {
  id: string; owner_id: string; status: "lost" | "seen" | "adoption"; state: "active" | "resolved" | "removed" | "pending" | "rejected"; name: string; species: string;
  color: string; size: string; gender: string; neighborhood: string; city: string; reference: string; event_date: string;
  description: string; contact_name: string; contact_phone: string; photo_key: string; created_at: number;
  age: string | null; neutered: string | null; vaccinated: string | null; review_note: string | null;
};

/** Campos que qualquer visitante pode ver. Contato e dono ficam de fora de propósito. */
export function publicListing(row: Row) {
  return {
    id: row.id, status: row.status, state: row.state, name: row.name, species: row.species, color: row.color, size: row.size,
    gender: row.gender, neighborhood: row.neighborhood, city: row.city, reference: row.reference, eventDate: row.event_date,
    description: row.description, age: row.age, neutered: row.neutered, vaccinated: row.vaccinated, photoUrl: `/api/photos/${row.photo_key}`, createdAt: row.created_at,
  };
}
export type PublicListing = ReturnType<typeof publicListing>;

export async function findActive(db: Db, id: string) {
  return db.prepare("SELECT * FROM listings WHERE id = ? AND state = 'active'").bind(id).first<Row>();
}

async function activeOrFail(db: Db, id: string) {
  const row = await findActive(db, id);
  if (!row) throw new HttpError(404, "Anúncio não encontrado.");
  return row;
}

export async function list({ env, url }: Context) {
  const where = ["state = 'active'"];
  const values: unknown[] = [];
  for (const [param, options] of [["status", LISTING_STATUSES], ["species", SPECIES], ["size", SIZES]] as const) {
    const value = url.searchParams.get(param);
    if (value && (options as readonly string[]).includes(value)) { where.push(`${param} = ?`); values.push(value); }
  }
  // Sem filtro de situação, a lista é de perdidos e avistados; adoção tem página própria.
  if (!(LISTING_STATUSES as readonly string[]).includes(url.searchParams.get("status") ?? "")) where.push("status <> 'adoption'");
  const query = url.searchParams.get("q")?.trim().slice(0, 60);
  if (query) {
    const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
    const columns = ["name", "color", "neighborhood", "city", "description"];
    where.push(`(${columns.map((column) => `${column} LIKE ? ESCAPE '\\'`).join(" OR ")})`);
    values.push(...columns.map(() => pattern));
  }
  const size = Math.min(Math.max(Number(url.searchParams.get("limit")) || 24, 1), 48);
  const offset = Math.max(Math.floor(Number(url.searchParams.get("offset")) || 0), 0);
  const { results } = await env.DB.prepare(`SELECT * FROM listings WHERE ${where.join(" AND ")} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .bind(...values, size + 1, offset)
    .all<Row>();
  return json({ listings: results.slice(0, size).map(publicListing), more: results.length > size });
}

export async function stats({ env }: Context) {
  const row = await env.DB.prepare(
    "SELECT COUNT(CASE WHEN state = 'active' THEN 1 END) AS active, COUNT(CASE WHEN state = 'resolved' THEN 1 END) AS reunited FROM listings WHERE status <> 'adoption'",
  ).first<{ active: number; reunited: number }>();
  return json({ active: row?.active ?? 0, reunited: row?.reunited ?? 0 });
}

export async function detail({ env }: Context, id: string) {
  return json(publicListing(await activeOrFail(env.DB, id)));
}

async function readPhoto(context: Context): Promise<Uint8Array> {
  const tooBig = () => new HttpError(413, "A foto deve ter até 4 MB.");
  if (Number(context.request.headers.get("content-length")) > MAX_PHOTO_BYTES) throw tooBig();
  const bytes = new Uint8Array(await context.request.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) throw tooBig();
  const clean = sanitizeJpeg(bytes);
  if (!clean) throw new HttpError(415, "Envie uma foto em formato JPEG.");
  return clean;
}

export async function uploadPhoto(context: Context) {
  const user = await requireMember(context);
  await limit(context, `photo:${user.id}`, 30, DAY);
  const bytes = await readPhoto(context);
  const key = `${crypto.randomUUID()}.jpg`;
  await context.env.BUCKET.put(key, bytes, { httpMetadata: { contentType: "image/jpeg" } });
  const vector = await embedImage(context.env.AI, bytes);
  await context.env.DB.prepare("INSERT INTO photos (key, owner_id, embedding, created_at) VALUES (?, ?, ?, ?)")
    .bind(key, user.id, vector && encodeVector(vector), context.now)
    .run();
  await audit(context, user.id, "photo");
  return json({ key }, 201);
}

export async function servePhoto(context: Context, key: string) {
  const missing = new HttpError(404, "Foto não encontrada.");
  if (!PHOTO_KEY.test(key)) throw missing;
  const row = await context.env.DB.prepare(
    `SELECT p.owner_id, l.state,
       EXISTS (SELECT 1 FROM products pr JOIN sponsors s ON s.id = pr.sponsor_id WHERE pr.photo_key = p.key AND ${LIVE_PRODUCT}) AS product
     FROM photos p LEFT JOIN listings l ON l.photo_key = p.key WHERE p.key = ?`,
  ).bind(context.now, context.now, key).first<{ owner_id: string; state: string | null; product: number }>();
  if (!row) throw missing;
  const open = row.state === "active" || row.product === 1;
  if (!open) {
    const viewer = await currentUser(context);
    if (viewer?.id !== row.owner_id && !isAdmin(context.env, viewer)) throw missing;
  }
  const object = await context.env.BUCKET.get(key);
  if (!object) throw missing;
  return new Response(object.body as BodyInit, {
    headers: { "content-type": "image/jpeg", "cache-control": open ? "public, max-age=300" : "private, no-store" },
  });
}

export async function create(context: Context) {
  const user = await requireMember(context);
  const result = validateListing(await readJson(context.request), context.now);
  if (!result.ok) throw new HttpError(400, result.error, result.field);
  const value = result.value;
  const free = await context.env.DB.prepare(
    `SELECT key FROM photos WHERE key = ? AND owner_id = ?
     AND NOT EXISTS (SELECT 1 FROM listings WHERE photo_key = photos.key) AND NOT EXISTS (SELECT 1 FROM products WHERE photo_key = photos.key)`,
  ).bind(value.photoKey, user.id).first();
  if (!free) throw new HttpError(400, "Envie a foto novamente.", "photoKey");
  await limit(context, `publish:${user.id}`, 10, DAY);
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  // Adoção só vai ao ar depois que a administração confere.
  const pending = value.status === "adoption";
  await context.env.DB.prepare(
    `INSERT INTO listings (id, owner_id, status, name, species, color, size, gender, neighborhood, city, reference, event_date, description, contact_name, contact_phone, photo_key, created_at, state, age, neutered, vaccinated)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, user.id, value.status, value.name, value.species, value.color, value.size, value.gender, value.neighborhood, value.city, value.reference, value.eventDate, value.description, value.contactName, value.contactPhone, value.photoKey, context.now, pending ? "pending" : "active", value.age, value.neutered, value.vaccinated).run();
  await audit(context, user.id, "publish");
  if (pending) await sendMail(context, adminEmails(context), `Adoção aguardando análise: ${value.name}`, [`Confira e aprove em: ${link(context, "/admin")}`]);
  return json({ id, pending }, 201);
}

export async function resolve(context: Context, id: string) {
  const user = await requireUser(context);
  const result = await context.env.DB.prepare("UPDATE listings SET state = 'resolved' WHERE id = ? AND owner_id = ? AND state = 'active'").bind(id, user.id).run();
  if (!result.meta.changes) throw new HttpError(404, "Anúncio não encontrado.");
  await audit(context, user.id, "resolve");
  return json({ ok: true });
}

export async function erase(env: Env, row: { id: string; photo_key: string }) {
  await env.BUCKET.delete(row.photo_key);
  await env.DB.prepare("DELETE FROM photos WHERE key = ?").bind(row.photo_key).run();
  await env.DB.prepare("DELETE FROM sightings WHERE listing_id = ?").bind(row.id).run();
  await env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(row.id).run();
}

export async function remove(context: Context, id: string) {
  const user = await requireUser(context);
  const row = await context.env.DB.prepare("SELECT id, photo_key FROM listings WHERE id = ? AND owner_id = ?").bind(id, user.id).first<Row>();
  if (!row) throw new HttpError(404, "Anúncio não encontrado.");
  await erase(context.env, row);
  await audit(context, user.id, "delete");
  return json({ ok: true });
}

export async function mine(context: Context) {
  const user = await requireUser(context);
  const db = context.env.DB;
  const owned = (await db.prepare("SELECT * FROM listings WHERE owner_id = ? ORDER BY created_at DESC LIMIT 100").bind(user.id).all<Row>()).results;
  const sightings = (await db.prepare(
    `SELECT s.listing_id, s.sender_name AS senderName, s.place, s.message, s.phone, s.created_at AS createdAt
     FROM sightings s JOIN listings l ON l.id = s.listing_id WHERE l.owner_id = ? ORDER BY s.created_at DESC LIMIT 500`,
  ).bind(user.id).all<{ listing_id: string }>()).results;
  const moderation = (await db.prepare(
    `SELECT r.listing_id, r.protocol, r.status, r.decision_note AS note
     FROM reports r JOIN listings l ON l.id = r.listing_id WHERE l.owner_id = ? AND r.status <> 'open'`,
  ).bind(user.id).all<{ listing_id: string }>()).results;
  return json({
    listings: owned.map((row) => ({
      ...publicListing(row),
      reviewNote: row.review_note,
      sightings: sightings.filter((item) => item.listing_id === row.id),
      moderation: moderation.filter((item) => item.listing_id === row.id),
    })),
  });
}

export async function contact(context: Context, id: string) {
  const user = await requireMember(context);
  await limit(context, `contact:${user.id}`, 20, HOUR);
  const row = await activeOrFail(context.env.DB, id);
  await audit(context, user.id, "contact");
  const intro = row.status === "adoption" ? `Olá! Quero adotar ${row.name}, que vi no EncontraPet:` : `Olá! Vi o alerta de ${row.name} no EncontraPet:`;
  const text = `${intro} ${new URL(`/animais/${row.id}`, context.env.SITE_URL)}`;
  return json({ name: row.contact_name, whatsapp: `https://wa.me/55${row.contact_phone}?text=${encodeURIComponent(text)}` });
}

export async function addSighting(context: Context, id: string) {
  const user = await requireMember(context);
  await limit(context, `sighting:${user.id}`, 10, HOUR);
  const row = await activeOrFail(context.env.DB, id);
  if (row.status === "adoption") throw new HttpError(400, "Anúncios de adoção não recebem pistas. Fale com o responsável.");
  const result = validateSighting(await readJson(context.request));
  if (!result.ok) throw new HttpError(400, result.error, result.field);
  await context.env.DB.prepare("INSERT INTO sightings (id, listing_id, sender_id, sender_name, place, message, phone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), row.id, user.id, user.name, result.value.place, result.value.message, result.value.phone, context.now)
    .run();
  await audit(context, user.id, "sighting");
  return json({ ok: true }, 201);
}

/** Busca por foto. A imagem é analisada e descartada: nada é armazenado. */
export async function match(context: Context) {
  const looking = context.url.searchParams.get("looking") ?? "";
  const species = context.url.searchParams.get("species") ?? "";
  if (!(STATUSES as readonly string[]).includes(looking) || !(SPECIES as readonly string[]).includes(species)) throw new HttpError(400, "Escolha a espécie e o tipo de busca.");
  await limit(context, `match:${clientIp(context.request)}`, 15, HOUR);
  await limit(context, "match:global", 2000, DAY);
  const vector = await embedImage(context.env.AI, await readPhoto(context));
  if (!vector) throw new HttpError(503, "A análise por foto está indisponível agora. Use os filtros da página de alertas.");
  const { results } = await context.env.DB.prepare(
    `SELECT l.*, p.embedding FROM listings l JOIN photos p ON p.key = l.photo_key
     WHERE l.state = 'active' AND l.status = ? AND l.species = ? AND p.embedding IS NOT NULL ORDER BY l.created_at DESC LIMIT 500`,
  ).bind(looking, species).all<Row & { embedding: string }>();
  const matches = rank(vector, results.map((row) => ({ row, vector: decodeVector(row.embedding) })), 8);
  return json({ compared: results.length, matches: matches.map(({ row }) => publicListing(row)) });
}
