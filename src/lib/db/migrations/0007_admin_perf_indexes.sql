CREATE INDEX IF NOT EXISTS "comenzi_created_at_idx"
  ON "comenzi" ("created_at");

CREATE INDEX IF NOT EXISTS "comenzi_status_created_at_idx"
  ON "comenzi" ("status", "created_at");

CREATE INDEX IF NOT EXISTS "plati_comanda_id_created_at_idx"
  ON "plati" ("comanda_id", "created_at");

CREATE INDEX IF NOT EXISTS "administrare_stock_varianta_produs_id_created_at_idx"
  ON "administrare_stock" ("varianta_produs_id", "created_at");

CREATE INDEX IF NOT EXISTS "imagini_produse_varianta_produs_id_created_at_idx"
  ON "imagini_produse" ("varianta_produs_id", "created_at");
