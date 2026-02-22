DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'plati'
      AND column_name = 'status'
      AND is_nullable = 'YES'
  ) THEN
    ALTER TABLE "plati" ALTER COLUMN "status" SET DEFAULT 'initiata';
    UPDATE "plati" SET "status" = 'initiata' WHERE "status" IS NULL;
    ALTER TABLE "plati" ALTER COLUMN "status" SET NOT NULL;
  END IF;
END $$;

ALTER TABLE "livrari" ALTER COLUMN "status" SET DEFAULT 'pregatire';
UPDATE "livrari" SET "status" = 'pregatire' WHERE "status" IS NULL;
ALTER TABLE "livrari" ALTER COLUMN "status" SET NOT NULL;

ALTER TABLE "comenzi" ALTER COLUMN "status" SET DEFAULT 'in_asteptare';
UPDATE "comenzi" SET "status" = 'in_asteptare' WHERE "status" IS NULL;
ALTER TABLE "comenzi" ALTER COLUMN "status" SET NOT NULL;

ALTER TABLE "comenzi" ALTER COLUMN "este_guest" SET DEFAULT false;
UPDATE "comenzi" SET "este_guest" = false WHERE "este_guest" IS NULL;
ALTER TABLE "comenzi" ALTER COLUMN "este_guest" SET NOT NULL;

ALTER TABLE "variante_produse" ALTER COLUMN "este_activa" SET DEFAULT true;
UPDATE "variante_produse" SET "este_activa" = true WHERE "este_activa" IS NULL;
ALTER TABLE "variante_produse" ALTER COLUMN "este_activa" SET NOT NULL;

ALTER TABLE "variante_produse" ALTER COLUMN "este_nou" SET DEFAULT false;
UPDATE "variante_produse" SET "este_nou" = false WHERE "este_nou" IS NULL;
ALTER TABLE "variante_produse" ALTER COLUMN "este_nou" SET NOT NULL;

ALTER TABLE "variante_produse" ALTER COLUMN "este_top" SET DEFAULT false;
UPDATE "variante_produse" SET "este_top" = false WHERE "este_top" IS NULL;
ALTER TABLE "variante_produse" ALTER COLUMN "este_top" SET NOT NULL;

ALTER TABLE "adrese" ALTER COLUMN "este_default" SET DEFAULT false;
UPDATE "adrese" SET "este_default" = false WHERE "este_default" IS NULL;
ALTER TABLE "adrese" ALTER COLUMN "este_default" SET NOT NULL;

ALTER TABLE "preturi" ALTER COLUMN "valuta" SET DEFAULT 'MDL';
UPDATE "preturi" SET "valuta" = 'MDL' WHERE "valuta" IS NULL OR btrim("valuta") = '';
ALTER TABLE "preturi" ALTER COLUMN "valuta" SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'livrari_cost_nonnegative'
  ) THEN
    ALTER TABLE "livrari"
      ADD CONSTRAINT "livrari_cost_nonnegative"
      CHECK ("cost" IS NULL OR "cost" >= 0);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'plati_valoare_nonnegative'
  ) THEN
    ALTER TABLE "plati"
      ADD CONSTRAINT "plati_valoare_nonnegative"
      CHECK ("valoare" IS NULL OR "valoare" >= 0);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'adrese_user_requires_user_id'
  ) THEN
    ALTER TABLE "adrese"
      ADD CONSTRAINT "adrese_user_requires_user_id"
      CHECK ("tip" <> 'user' OR "user_id" IS NOT NULL);
  END IF;
END $$;

-- Keep one delivery row per order by preserving the latest write.
WITH ranked AS (
  SELECT id,
         row_number() OVER (PARTITION BY comanda_id ORDER BY id DESC) AS rn
  FROM livrari
)
DELETE FROM livrari l
USING ranked r
WHERE l.id = r.id
  AND r.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS "livrari_comanda_id_unique"
  ON "livrari" USING btree ("comanda_id");

ALTER TABLE "iteme_comanda" DROP CONSTRAINT IF EXISTS "iteme_comanda_comanda_id_comenzi_id_fk";
ALTER TABLE "iteme_comanda"
  ADD CONSTRAINT "iteme_comanda_comanda_id_comenzi_id_fk"
  FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE restrict ON UPDATE no action;

ALTER TABLE "plati" DROP CONSTRAINT IF EXISTS "plati_comanda_id_comenzi_id_fk";
ALTER TABLE "plati"
  ADD CONSTRAINT "plati_comanda_id_comenzi_id_fk"
  FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE restrict ON UPDATE no action;

ALTER TABLE "livrari" DROP CONSTRAINT IF EXISTS "livrari_comanda_id_comenzi_id_fk";
ALTER TABLE "livrari"
  ADD CONSTRAINT "livrari_comanda_id_comenzi_id_fk"
  FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE restrict ON UPDATE no action;

CREATE EXTENSION IF NOT EXISTS btree_gist;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'preturi_no_overlap_per_tip'
  ) THEN
    ALTER TABLE "preturi"
      ADD CONSTRAINT "preturi_no_overlap_per_tip"
      EXCLUDE USING gist (
        "varianta_produs_id" WITH =,
        "tip" WITH =,
        tstzrange("valid_din", COALESCE("valid_pana", 'infinity'::timestamptz), '[]') WITH &&
      );
  END IF;
END $$;
