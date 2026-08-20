import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { animals } from "../db/schema";
import type { Pet } from "./pets";

export async function getStoredPet(id: string): Promise<Pet | undefined> {
  try {
    const [animal] = await getDb().select().from(animals).where(eq(animals.id, id)).limit(1);
    if (!animal || animal.resolved) return undefined;
    return {
      id: animal.id, name: animal.name || "Sem nome",
      species: animal.species === "Gato" ? "Gato" : "Cachorro",
      breed: `${animal.breed || "SRD"} · porte ${animal.size.toLocaleLowerCase("pt-BR")}`,
      color: animal.color, size: animal.size as Pet["size"], gender: animal.gender as Pet["gender"],
      status: animal.status === "seen" ? "seen" : "lost", neighborhood: animal.neighborhood,
      city: animal.city, reference: animal.reference,
      date: new Date(`${animal.eventDate}T12:00:00`).toLocaleDateString("pt-BR"),
      time: "publicado recentemente", distance: "na região", description: animal.description,
      contactName: animal.contactName, contactPhone: animal.contactPhone,
      emoji: animal.species === "Gato" ? "G" : "C",
      artClass: animal.status === "seen" ? "art-mint" : "art-coral",
      imageUrl: animal.imageKey ? `/api/uploads/${animal.imageKey}` : undefined,
    };
  } catch { return undefined; }
}
