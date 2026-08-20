import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const animals = sqliteTable("animals", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  species: text("species").notNull(),
  breed: text("breed").notNull().default("SRD"),
  color: text("color").notNull(),
  size: text("size").notNull(),
  gender: text("gender").notNull().default("Não informado"),
  status: text("status").notNull(),
  neighborhood: text("neighborhood").notNull(),
  city: text("city").notNull(),
  reference: text("reference").notNull(),
  eventDate: text("event_date").notNull(),
  description: text("description").notNull(),
  contactName: text("contact_name").notNull(),
  contactPhone: text("contact_phone").notNull(),
  imageKey: text("image_key"),
  ownerEmail: text("owner_email").notNull(),
  resolved: integer("resolved", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
