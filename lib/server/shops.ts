import { audit, requireAdmin, type Context } from "./context.ts";
import { HttpError, json, readJson } from "./http.ts";
import { validateProduct } from "./validation.ts";

/** Condição de produto no ar: não retirado e de loja com patrocínio vigente. Parâmetros: agora, agora. */
export const LIVE_PRODUCT = "pr.state = 'active' AND pr.ended_at IS NULL AND s.starts_at <= ? AND s.ends_at > ?";

const formatCnpj = (digits: string) => digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");

type Item = {
  id: string; name: string; description: string; price_cents: number; photo_key: string;
  sponsor_id: string; store: string; tagline: string; document: string; address: string;
};

/** Vitrine pública: cada loja identificada (nome, CNPJ e endereço), sem pagamento pelo site. */
export async function list({ env, now }: Context) {
  const { results } = await env.DB.prepare(
    `SELECT pr.id, pr.name, pr.description, pr.price_cents, pr.photo_key, s.id AS sponsor_id, s.name AS store, s.tagline,
            s.advertiser_document AS document, s.address
     FROM products pr JOIN sponsors s ON s.id = pr.sponsor_id WHERE ${LIVE_PRODUCT} ORDER BY s.created_at, pr.created_at LIMIT 300`,
  ).bind(now, now).all<Item>();
  const shops = new Map<string, { id: string; name: string; tagline: string; document: string; address: string; products: unknown[] }>();
  for (const item of results) {
    const shop = shops.get(item.sponsor_id)
      ?? { id: item.sponsor_id, name: item.store, tagline: item.tagline, document: formatCnpj(item.document), address: item.address, products: [] };
    shop.products.push({ id: item.id, name: item.name, description: item.description, priceCents: item.price_cents, photoUrl: `/api/photos/${item.photo_key}` });
    shops.set(item.sponsor_id, shop);
  }
  return json({ shops: [...shops.values()] });
}

export async function visit({ env, now }: Context, id: string) {
  const row = await env.DB.prepare(`SELECT pr.name, s.whatsapp FROM products pr JOIN sponsors s ON s.id = pr.sponsor_id WHERE pr.id = ? AND ${LIVE_PRODUCT}`)
    .bind(id, now, now)
    .first<{ name: string; whatsapp: string }>();
  if (!row) throw new HttpError(404, "Produto não está mais anunciado.");
  await env.DB.prepare("UPDATE products SET clicks = clicks + 1 WHERE id = ?").bind(id).run();
  const text = `Olá! Vi o produto "${row.name}" na vitrine do EncontraPet.`;
  return new Response(null, { status: 302, headers: { location: `https://wa.me/55${row.whatsapp}?text=${encodeURIComponent(text)}`, "cache-control": "no-store" } });
}

export async function all(context: Context) {
  await requireAdmin(context);
  const { results } = await context.env.DB.prepare(
    `SELECT pr.id, pr.name, pr.price_cents AS priceCents, pr.clicks, pr.state, pr.ended_at AS endedAt, s.name AS store, s.ends_at AS storeEndsAt
     FROM products pr JOIN sponsors s ON s.id = pr.sponsor_id ORDER BY pr.created_at DESC LIMIT 300`,
  ).all();
  return json({ products: results });
}

export async function create(context: Context) {
  const admin = await requireAdmin(context);
  const result = validateProduct(await readJson(context.request));
  if (!result.ok) throw new HttpError(400, result.error, result.field);
  const value = result.value;
  const db = context.env.DB;
  const store = await db.prepare("SELECT advertiser_document AS document, whatsapp, address FROM sponsors WHERE id = ? AND ends_at > ?")
    .bind(value.sponsorId, context.now)
    .first<{ document: string; whatsapp: string | null; address: string | null }>();
  if (!store) throw new HttpError(400, "Escolha um patrocínio ativo.", "sponsorId");
  if (store.document.length !== 14 || !store.whatsapp || !store.address) {
    throw new HttpError(400, "Para anunciar produtos, a loja precisa de CNPJ, WhatsApp e endereço cadastrados.", "sponsorId");
  }
  const free = await db.prepare(
    `SELECT key FROM photos WHERE key = ? AND owner_id = ?
     AND NOT EXISTS (SELECT 1 FROM listings WHERE photo_key = photos.key) AND NOT EXISTS (SELECT 1 FROM products WHERE photo_key = photos.key)`,
  ).bind(value.photoKey, admin.id).first();
  if (!free) throw new HttpError(400, "Envie a foto novamente.", "photoKey");
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  await db.prepare("INSERT INTO products (id, sponsor_id, name, description, price_cents, photo_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, value.sponsorId, value.name, value.description, value.priceCents, value.photoKey, context.now)
    .run();
  await audit(context, admin.id, "product:create");
  return json({ id }, 201);
}

export async function end(context: Context, id: string) {
  const admin = await requireAdmin(context);
  const result = await context.env.DB.prepare("UPDATE products SET ended_at = ? WHERE id = ? AND ended_at IS NULL").bind(context.now, id).run();
  if (!result.meta.changes) throw new HttpError(404, "Produto não está na vitrine.");
  await audit(context, admin.id, "product:end");
  return json({ ok: true });
}
