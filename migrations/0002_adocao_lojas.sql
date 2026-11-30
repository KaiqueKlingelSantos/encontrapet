-- Adoção (com aprovação) e vitrine de lojas parceiras.
-- O SQLite não altera restrições CHECK: a tabela de anúncios é recriada com os dados.
CREATE TABLE listings_new (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('lost', 'seen', 'adoption')),
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'resolved', 'removed', 'pending', 'rejected')),
  name TEXT NOT NULL,
  species TEXT NOT NULL,
  color TEXT NOT NULL,
  size TEXT NOT NULL,
  gender TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  city TEXT NOT NULL,
  reference TEXT NOT NULL,
  event_date TEXT NOT NULL,
  description TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  photo_key TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  age TEXT,
  neutered TEXT,
  vaccinated TEXT,
  review_note TEXT
);
INSERT INTO listings_new (id, owner_id, status, state, name, species, color, size, gender, neighborhood, city, reference, event_date, description, contact_name, contact_phone, photo_key, created_at)
  SELECT id, owner_id, status, state, name, species, color, size, gender, neighborhood, city, reference, event_date, description, contact_name, contact_phone, photo_key, created_at FROM listings;
DROP TABLE listings;
ALTER TABLE listings_new RENAME TO listings;
CREATE INDEX listings_public ON listings (state, status, species, created_at DESC);
CREATE INDEX listings_owner ON listings (owner_id);

ALTER TABLE sponsors ADD COLUMN whatsapp TEXT;
ALTER TABLE sponsors ADD COLUMN address TEXT;

-- Produtos anunciados por lojas patrocinadoras: guardados até 1 ano após o fim da veiculação.
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  sponsor_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  photo_key TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'removed')),
  ended_at INTEGER,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX products_sponsor ON products (sponsor_id);
