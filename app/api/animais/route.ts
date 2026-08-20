import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { animals } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";

type AnimalRow = typeof animals.$inferSelect;

function presentAnimal(animal: AnimalRow) {
  const isDog = animal.species === "Cachorro";
  return {
    id: animal.id, name: animal.name || "Sem nome", species: animal.species,
    breed: `${animal.breed || "SRD"} · porte ${animal.size.toLocaleLowerCase("pt-BR")}`,
    color: animal.color, size: animal.size, gender: animal.gender, status: animal.status,
    neighborhood: animal.neighborhood, city: animal.city, reference: animal.reference,
    date: new Date(`${animal.eventDate}T12:00:00`).toLocaleDateString("pt-BR"),
    time: "publicado recentemente", distance: "na região", description: animal.description,
    contactName: animal.contactName, contactPhone: animal.contactPhone,
    emoji: isDog ? "C" : "G", artClass: animal.status === "lost" ? "art-coral" : "art-mint",
    imageUrl: animal.imageKey ? `/api/uploads/${animal.imageKey}` : undefined,
    resolved: animal.resolved,
  };
}

function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Erro inesperado";
  return message.includes("no such table") ? "A base de alertas ainda está sendo preparada." : message;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const user = url.searchParams.get("mine") ? await getChatGPTUser() : null;
    if (url.searchParams.get("mine") && !user) return Response.json({ error: "Não autenticado" }, { status: 401 });
    const db = getDb();
    const query = db.select().from(animals);
    const rows = user
      ? await query.where(eq(animals.ownerEmail, user.email)).orderBy(desc(animals.createdAt)).limit(50)
      : await query.orderBy(desc(animals.createdAt)).limit(50);
    return Response.json({ animals: rows.filter((row) => !row.resolved).map(presentAnimal) });
  } catch (error) {
    return Response.json({ animals: [], error: errorMessage(error) }, { status: 200 });
  }
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Entre na sua conta para publicar." }, { status: 401 });
  try {
    const input = await request.json() as Record<string, string>;
    const required = ["species", "color", "size", "status", "neighborhood", "city", "reference", "eventDate", "description", "contactName", "contactPhone"];
    const missing = required.find((field) => !input[field]?.trim());
    if (missing) return Response.json({ error: `Campo obrigatório ausente: ${missing}` }, { status: 400 });
    if (!["lost", "seen"].includes(input.status)) return Response.json({ error: "Status inválido" }, { status: 400 });
    const id = crypto.randomUUID().slice(0, 12);
    const [animal] = await getDb().insert(animals).values({ id, name: input.name?.trim() || "Sem nome", species: input.species.trim(), breed: input.breed?.trim() || "SRD", color: input.color.trim(), size: input.size.trim(), gender: input.gender?.trim() || "Não informado", status: input.status, neighborhood: input.neighborhood.trim(), city: input.city.trim(), reference: input.reference.trim(), eventDate: input.eventDate, description: input.description.trim(), contactName: input.contactName.trim(), contactPhone: input.contactPhone.trim(), imageKey: input.imageKey?.trim() || null, ownerEmail: user.email }).returning();
    return Response.json({ animal: presentAnimal(animal) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 500 });
  }
}
