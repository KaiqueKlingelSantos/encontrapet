import type { Ai } from "./types.ts";

export const EMBEDDING_MODEL = "@cf/google/embeddinggemma-2";
const DIMENSIONS = 256;

export function normalize(values: ArrayLike<number>): Float32Array {
  const vector = Float32Array.from(values);
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length);
}

export function encodeVector(vector: Float32Array): string {
  const bytes = new Uint8Array(vector.buffer, vector.byteOffset, vector.byteLength);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function decodeVector(text: string): Float32Array {
  const bytes = Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  return new Float32Array(bytes.buffer);
}

/** Ordena por similaridade de cosseno (os vetores já chegam normalizados). */
export function rank<T extends { vector: Float32Array }>(query: Float32Array, candidates: T[], limit: number): (T & { score: number })[] {
  return candidates
    .filter((candidate) => candidate.vector.length === query.length)
    .map((candidate) => ({ ...candidate, score: candidate.vector.reduce((sum, value, index) => sum + value * query[index], 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Vetor que representa a foto; null quando a IA está indisponível, sem derrubar a publicação. */
export async function embedImage(ai: Ai, jpegBytes: Uint8Array): Promise<Float32Array | null> {
  let binary = "";
  for (let at = 0; at < jpegBytes.length; at += 8192) binary += String.fromCharCode(...jpegBytes.subarray(at, at + 8192));
  try {
    const response = (await ai.run(EMBEDDING_MODEL, {
      messages: [{ role: "user", content: [{ type: "image_url", image_url: { url: `data:image/jpeg;base64,${btoa(binary)}` } }] }],
      dimensions: DIMENSIONS,
    })) as { data?: { embedding?: number[] }[] };
    const embedding = response?.data?.[0]?.embedding;
    return Array.isArray(embedding) && embedding.length ? normalize(embedding) : null;
  } catch (error) {
    console.error("Falha ao analisar a foto com IA", error);
    return null;
  }
}
