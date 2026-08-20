import { and, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { animals } from "../../../../db/schema";
import { getChatGPTUser } from "../../../chatgpt-auth";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  const input = await request.json() as { resolved?: boolean };
  if (input.resolved !== true) return Response.json({ error: "Atualização inválida" }, { status: 400 });
  const rows = await getDb().update(animals).set({ resolved: true }).where(and(eq(animals.id, id), eq(animals.ownerEmail, user.email))).returning({ id: animals.id });
  if (!rows.length) return Response.json({ error: "Anúncio não encontrado" }, { status: 404 });
  return Response.json({ updated: true });
}
