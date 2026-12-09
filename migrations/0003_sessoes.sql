-- Permite encerrar todas as sessões de uma pessoa: tokens com versão antiga deixam de valer.
ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0;
