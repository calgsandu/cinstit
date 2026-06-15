-- Reguli de joc cu scop flexibil: reducere/produs pe toate produsele sau pe
-- produse anume (unul sau mai multe).

DO $$ BEGIN
  CREATE TYPE "aplicare_premiu_joc" AS ENUM ('toate', 'produse');
EXCEPTION WHEN duplicate_object THEN null; END $$;

ALTER TABLE "joc_reguli_premii"
  ADD COLUMN IF NOT EXISTS "aplica_pe" "aplicare_premiu_joc" NOT NULL DEFAULT 'toate';

ALTER TABLE "joc_reguli_premii"
  DROP CONSTRAINT IF EXISTS "joc_reguli_premiu_consistent";
ALTER TABLE "joc_reguli_premii"
  DROP CONSTRAINT IF EXISTS "joc_reguli_valoare_pt_reducere";
ALTER TABLE "joc_reguli_premii"
  ADD CONSTRAINT "joc_reguli_valoare_pt_reducere"
  CHECK ("tip_premiu" = 'produs' OR "valoare" IS NOT NULL);

CREATE TABLE IF NOT EXISTS "joc_reguli_produse" (
  "id" serial PRIMARY KEY NOT NULL,
  "regula_id" integer NOT NULL REFERENCES "joc_reguli_premii"("id") ON DELETE CASCADE,
  "varianta_produs_id" integer NOT NULL REFERENCES "variante_produse"("id") ON DELETE CASCADE,
  CONSTRAINT "joc_reguli_produse_unique" UNIQUE ("regula_id", "varianta_produs_id")
);
CREATE INDEX IF NOT EXISTS "joc_reguli_produse_regula_idx"
  ON "joc_reguli_produse" ("regula_id");

-- Migrare reguli "produs" existente: scop = produse + variantul in tabela noua.
UPDATE "joc_reguli_premii"
  SET "aplica_pe" = 'produse'
  WHERE "tip_premiu" = 'produs' AND "varianta_produs_id" IS NOT NULL;

INSERT INTO "joc_reguli_produse" ("regula_id", "varianta_produs_id")
  SELECT "id", "varianta_produs_id" FROM "joc_reguli_premii"
  WHERE "varianta_produs_id" IS NOT NULL AND "aplica_pe" = 'produse'
ON CONFLICT DO NOTHING;
