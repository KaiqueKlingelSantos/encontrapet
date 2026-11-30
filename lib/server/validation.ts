export type Result<T> = { ok: true; value: T } | { ok: false; field: string; error: string };

export const SPECIES = ["Cachorro", "Gato"] as const;
export const SIZES = ["Pequeno", "Médio", "Grande"] as const;
export const GENDERS = ["Macho", "Fêmea", "Não informado"] as const;
export const STATUSES = ["lost", "seen"] as const;
export const REPORT_REASONS = ["golpe", "falso", "dados-pessoais", "foto-indevida", "crime", "outro"] as const;
export const PHOTO_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;

class Invalid extends Error {
  field: string;
  constructor(field: string, message: string) { super(message); this.field = field; }
}

function reader(input: unknown) {
  const data = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (field: string, label: string, max: number, required = true): string => {
    const raw = data[field] ?? "";
    if (typeof raw !== "string") throw new Invalid(field, `${label}: valor inválido.`);
    const value = raw.trim();
    if (required && !value) throw new Invalid(field, `Preencha o campo ${label}.`);
    if (value.length > max) throw new Invalid(field, `${label}: use no máximo ${max} caracteres.`);
    return value;
  };
  const option = <T extends string>(field: string, label: string, options: readonly T[]): T => {
    const value = text(field, label, 40) as T;
    if (!options.includes(value)) throw new Invalid(field, `${label}: opção inválida.`);
    return value;
  };
  return { text, option, data };
}

function check<T>(build: () => T): Result<T> {
  try {
    return { ok: true, value: build() };
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, field: error.field, error: error.message };
    throw error;
  }
}

/** Telefone brasileiro com DDD, só dígitos; null se não for válido. */
export function normalizePhone(value: string): string | null {
  let digits = value.replace(/\D/g, "");
  if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
  return /^[1-9][0-9]\d{8,9}$/.test(digits) ? digits : null;
}

function phone(field: string, value: string): string {
  const digits = normalizePhone(value);
  if (!digits) throw new Invalid(field, "Informe um telefone com DDD, por exemplo (14) 99999-9999.");
  return digits;
}

function pastDate(field: string, value: string, now: number): string {
  const time = Date.parse(`${value}T00:00:00Z`);
  const exists = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
  if (!exists || time > now || value < "2000-01-01") throw new Invalid(field, "Informe uma data válida, até hoje.");
  return value;
}

export function validateListing(input: unknown, now: number) {
  return check(() => {
    const { text, option } = reader(input);
    const photoKey = text("photoKey", "Foto", 60);
    if (!PHOTO_KEY.test(photoKey)) throw new Invalid("photoKey", "Envie a foto novamente.");
    return {
      status: option("status", "Tipo de alerta", STATUSES),
      name: text("name", "Nome", 60, false) || "Sem nome",
      species: option("species", "Espécie", SPECIES),
      color: text("color", "Cor", 60),
      size: option("size", "Porte", SIZES),
      gender: option("gender", "Sexo", GENDERS),
      neighborhood: text("neighborhood", "Bairro", 80),
      city: text("city", "Cidade", 80),
      reference: text("reference", "Ponto de referência", 160),
      eventDate: pastDate("eventDate", text("eventDate", "Data", 10), now),
      description: text("description", "Características", 1000),
      contactName: text("contactName", "Seu nome", 80),
      contactPhone: phone("contactPhone", text("contactPhone", "Telefone", 30)),
      photoKey,
    };
  });
}

export function validateSighting(input: unknown) {
  return check(() => {
    const { text } = reader(input);
    const contact = text("phone", "Telefone", 30, false);
    return { place: text("place", "Onde você viu", 160), message: text("message", "O que aconteceu", 600), phone: contact ? phone("phone", contact) : null };
  });
}

export function validateReport(input: unknown) {
  return check(() => {
    const { text, option } = reader(input);
    const reporterEmail = text("reporterEmail", "Seu e-mail", 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) throw new Invalid("reporterEmail", "Informe um e-mail válido.");
    return {
      listingId: text("listingId", "Anúncio", 40),
      reporterName: text("reporterName", "Seu nome", 80),
      reporterEmail,
      reason: option("reason", "Motivo", REPORT_REASONS),
      details: text("details", "Explicação", 1000),
    };
  });
}

export function validateSponsor(input: unknown, now: number) {
  return check(() => {
    const { text, data } = reader(input);
    const url = text("url", "Link", 200);
    if (!URL.canParse(url) || new URL(url).protocol !== "https:") throw new Invalid("url", "Use um link que comece com https://");
    const days = Number(data.days);
    if (!Number.isInteger(days) || days < 1 || days > 366) throw new Invalid("days", "Duração entre 1 e 366 dias.");
    const document = text("advertiserDocument", "CPF ou CNPJ", 20).replace(/\D/g, "");
    if (![11, 14].includes(document.length)) throw new Invalid("advertiserDocument", "Informe um CPF ou CNPJ completo.");
    return {
      name: text("name", "Nome", 60),
      tagline: text("tagline", "Chamada", 90),
      url,
      advertiserDocument: document,
      advertiserContact: text("advertiserContact", "Contato do anunciante", 120),
      startsAt: now,
      endsAt: now + days * 86_400_000,
    };
  });
}
