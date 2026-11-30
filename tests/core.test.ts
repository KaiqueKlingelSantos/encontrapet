import assert from "node:assert/strict";
import test from "node:test";
import { signToken, verifyToken, safeReturnPath } from "../lib/server/session.ts";
import { buildAuthUrl, readIdToken } from "../lib/server/google.ts";
import { sanitizeJpeg } from "../lib/server/images.ts";
import { validateListing, normalizePhone } from "../lib/server/validation.ts";
import { encodeVector, decodeVector, normalize, rank, embedImage } from "../lib/server/similarity.ts";
import { allow } from "../lib/server/ratelimit.ts";
import { jpeg, testDb, testEnv } from "./helpers.ts";

const SECRET = "segredo-de-teste-com-pelo-menos-32-caracteres";

test("sessão assinada volta íntegra", async () => {
  const token = await signToken({ sub: "u1" }, SECRET, 1000, 0);
  assert.equal((await verifyToken<{ sub: string }>(token, SECRET, 500))?.sub, "u1");
});

test("sessão adulterada, vencida, com outro segredo ou lixo é recusada", async () => {
  const token = await signToken({ sub: "u1" }, SECRET, 1000, 0);
  const [body, signature] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ sub: "u2", exp: 9999 })).toString("base64url");
  assert.equal(await verifyToken(`${forged}.${signature}`, SECRET, 500), null);
  assert.equal(await verifyToken(token, SECRET, 1001), null);
  assert.equal(await verifyToken(token, SECRET.replace("s", "x"), 500), null);
  assert.equal(await verifyToken(`${body}.@@@`, SECRET, 500), null);
  assert.equal(await verifyToken("", SECRET, 500), null);
});

test("segredo curto não é aceito", async () => {
  await assert.rejects(signToken({}, "curto", 1000, 0), /SESSION_SECRET/);
});

test("retorno após login nunca sai do site", () => {
  assert.equal(safeReturnPath("/publicar?x=1"), "/publicar?x=1");
  for (const bad of ["https://mal.com", "//mal.com", "/\\mal.com", "", null, "/auth/logout"]) assert.equal(safeReturnPath(bad), "/");
});

test("URL do Google leva state, nonce e PKCE", async () => {
  const url = new URL(await buildAuthUrl({ clientId: "abc", redirectUri: "https://s/auth/callback", state: "st", nonce: "no", verifier: "v".repeat(43) }));
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.searchParams.get("state"), "st");
  assert.equal(url.searchParams.get("nonce"), "no");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.notEqual(url.searchParams.get("code_challenge"), "v".repeat(43));
});

const idToken = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;
const claims = { iss: "https://accounts.google.com", aud: "abc", exp: 100, nonce: "no", sub: "g1", email: "A@Example.com", email_verified: true, name: "Ana" };

test("identidade válida do Google é aceita", () => {
  assert.deepEqual(readIdToken(idToken(claims), { clientId: "abc", nonce: "no", now: 50_000 }), { id: "g1", email: "a@example.com", name: "Ana" });
});

test("identidade com emissor, público, prazo, nonce ou e-mail inválido é recusada", () => {
  for (const wrong of [{ iss: "mal" }, { aud: "outro" }, { exp: 10 }, { nonce: "x" }, { email_verified: false }, { sub: "" }]) {
    assert.equal(readIdToken(idToken({ ...claims, ...wrong }), { clientId: "abc", nonce: "no", now: 50_000 }), null, JSON.stringify(wrong));
  }
});

test("metadados da foto (GPS/EXIF e comentários) são removidos, inclusive o que vem depois do fim", () => {
  const exif = [0xff, 0xe1, 0x00, 0x06, 0x47, 0x50, 0x53, 0x21];
  const comment = [0xff, 0xfe, 0x00, 0x04, 0x41, 0x42];
  const dirty = new Uint8Array([...jpeg(7, [...exif, ...comment]), 0x47, 0x50, 0x53]);
  assert.deepEqual(sanitizeJpeg(dirty), jpeg(7));
});

test("arquivo que não é JPEG ou está truncado é recusado", () => {
  assert.equal(sanitizeJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), null);
  assert.equal(sanitizeJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff])), null);
  assert.equal(sanitizeJpeg(jpeg(1).slice(0, -2)), null);
});

const listing = { status: "lost", name: "Thor", species: "Cachorro", color: "Caramelo", size: "Médio", gender: "Macho", neighborhood: "Centro", city: "Ourinhos", reference: "Praça", eventDate: "2026-11-29", description: "Coleira azul", contactName: "Ana", contactPhone: "(14) 99999-8888", photoKey: "0b8f3c1e-1111-4222-8333-abcdefabcdef.jpg" };
const NOW = Date.parse("2026-11-30T15:00:00Z");

test("anúncio completo é aceito e o telefone é padronizado", () => {
  const result = validateListing(listing, NOW);
  assert.ok(result.ok);
  assert.equal(result.value.contactPhone, "14999998888");
});

test("anúncio sem nome vira 'Sem nome'", () => {
  const result = validateListing({ ...listing, name: " " }, NOW);
  assert.ok(result.ok);
  assert.equal(result.value.name, "Sem nome");
});

test("anúncio inválido aponta o campo", () => {
  for (const [field, value] of [["species", "Dragão"], ["size", "XG"], ["status", "x"], ["color", ""], ["eventDate", "2026-02-30"], ["eventDate", "2027-01-01"], ["contactPhone", "123"], ["photoKey", "../segredo"], ["description", "a".repeat(1001)], ["city", 5]] as const) {
    const result = validateListing({ ...listing, [field]: value }, NOW);
    assert.equal(result.ok, false, `${field}=${String(value).slice(0, 20)}`);
    if (!result.ok) assert.equal(result.field, field);
  }
});

test("telefone aceita +55 e recusa números curtos", () => {
  assert.equal(normalizePhone("+55 14 99999-8888"), "14999998888");
  assert.equal(normalizePhone("1433221100"), "1433221100");
  assert.equal(normalizePhone("999"), null);
});

test("vetor sobrevive à gravação e a classificação ordena do mais parecido ao menos", () => {
  const query = normalize([1, 0]);
  const stored = decodeVector(encodeVector(normalize([3, 4])));
  assert.ok(Math.abs(stored[0] - 0.6) < 1e-6);
  const result = rank(query, [{ id: "longe", vector: normalize([0, 1]) }, { id: "perto", vector: normalize([1, 0.1]) }, { id: "outro-tamanho", vector: normalize([1, 0, 0]) }], 5);
  assert.deepEqual(result.map((item) => item.id), ["perto", "longe"]);
});

test("falha ou resposta estranha da IA devolve null em vez de quebrar", async () => {
  assert.equal(await embedImage({ run: async () => { throw new Error("fora do ar"); } }, jpeg()), null);
  assert.equal(await embedImage({ run: async () => ({}) }, jpeg()), null);
  assert.ok(await embedImage(testEnv().AI, jpeg()));
});

test("limite de uso bloqueia o excesso e libera na janela seguinte", async () => {
  const db = testDb();
  assert.equal(await allow(db, "ip:1", 2, 1000, 0), true);
  assert.equal(await allow(db, "ip:1", 2, 1000, 10), true);
  assert.equal(await allow(db, "ip:1", 2, 1000, 20), false);
  assert.equal(await allow(db, "ip:2", 2, 1000, 20), true);
  assert.equal(await allow(db, "ip:1", 2, 1000, 1500), true);
});
