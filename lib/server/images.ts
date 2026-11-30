export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/**
 * Reescreve um JPEG sem os blocos APP1..APP13, APP15 e comentários (EXIF, GPS, autor),
 * descartando também qualquer dado após o fim da imagem. Devolve null se o arquivo for inválido.
 */
export function sanitizeJpeg(input: Uint8Array): Uint8Array | null {
  if (input[0] !== 0xff || input[1] !== 0xd8) return null;
  const parts: Uint8Array[] = [input.subarray(0, 2)];
  let at = 2;
  let hasScan = false;
  while (at + 1 < input.length) {
    if (input[at] !== 0xff) return null;
    const marker = input[at + 1];
    if (marker === 0xff) { at += 1; continue; }
    if (marker === 0xd9) {
      if (!hasScan) return null;
      parts.push(input.subarray(at, at + 2));
      return concat(parts);
    }
    if (at + 3 >= input.length) return null;
    const length = (input[at + 2] << 8) | input[at + 3];
    let end = at + 2 + length;
    if (length < 2 || end > input.length) return null;
    if (marker === 0xda) {
      hasScan = true;
      // Dados comprimidos seguem até o próximo marcador real (FF00 e FFD0–FFD7 fazem parte deles).
      while (end + 1 < input.length) {
        const next = input[end + 1];
        if (input[end] === 0xff && next !== 0x00 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) break;
        end += 1;
      }
    }
    const metadata = marker === 0xfe || (marker >= 0xe1 && marker <= 0xef && marker !== 0xee);
    if (!metadata) parts.push(input.subarray(at, end));
    at = end;
  }
  return null;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
