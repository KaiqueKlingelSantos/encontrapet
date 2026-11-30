-- Datas em milissegundos desde 1970 (UTC).
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  terms_version TEXT,
  terms_accepted_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE photos (
  key TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  embedding TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE listings (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('lost', 'seen')),
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'resolved', 'removed')),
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
  created_at INTEGER NOT NULL
);
CREATE INDEX listings_public ON listings (state, status, species, created_at DESC);
CREATE INDEX listings_owner ON listings (owner_id);

CREATE TABLE sightings (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  place TEXT NOT NULL,
  message TEXT NOT NULL,
  phone TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX sightings_listing ON sightings (listing_id, created_at DESC);

CREATE TABLE reports (
  protocol TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  reporter_email TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'removed', 'kept')),
  decision_note TEXT,
  contest TEXT,
  pending INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);

-- Registro de anunciantes: guardado até 1 ano após o fim da veiculação.
CREATE TABLE sponsors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  url TEXT NOT NULL,
  advertiser_document TEXT NOT NULL,
  advertiser_contact TEXT NOT NULL,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- Registros de acesso: apagados após 6 meses.
CREATE TABLE access_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  action TEXT NOT NULL,
  ip TEXT NOT NULL,
  port TEXT,
  at INTEGER NOT NULL
);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
