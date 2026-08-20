import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";

const allowedTypes: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Não autenticado" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Foto obrigatória" }, { status: 400 });
  const extension = allowedTypes[file.type];
  if (!extension) return Response.json({ error: "Formato de imagem inválido" }, { status: 415 });
  if (file.size > 5 * 1024 * 1024) return Response.json({ error: "A foto deve ter até 5 MB" }, { status: 413 });
  const key = `${crypto.randomUUID()}.${extension}`;
  await env.BUCKET.put(key, file.stream(), { httpMetadata: { contentType: file.type }, customMetadata: { owner: user.email } });
  return Response.json({ key }, { status: 201 });
}
