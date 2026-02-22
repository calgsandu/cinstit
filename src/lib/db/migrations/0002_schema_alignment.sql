DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'tip_adresa'
      AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."tip_adresa" AS ENUM('user', 'snapshot');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'tip_valoare_atribut'
      AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."tip_valoare_atribut" AS ENUM('text', 'color', 'number', 'boolean');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "adrese" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" text,
  "tip" "tip_adresa" NOT NULL DEFAULT 'user',
  "label" varchar(100),
  "nume_destinatar" varchar(255),
  "telefon" varchar(20),
  "oras" varchar(100) NOT NULL,
  "strada" varchar(255) NOT NULL,
  "regiune" varchar(100),
  "cod_postal" varchar(20),
  "tara" varchar(100) DEFAULT 'MD',
  "este_default" boolean DEFAULT false,
  "sursa_adresa_id" integer,
  "locked_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'adrese_snapshot_locked_at'
  ) THEN
    ALTER TABLE "adrese"
    ADD CONSTRAINT "adrese_snapshot_locked_at"
    CHECK ("tip" <> 'snapshot' OR "locked_at" IS NOT NULL);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'adrese_sursa_adresa_id_adrese_id_fk'
  ) THEN
    ALTER TABLE "adrese"
    ADD CONSTRAINT "adrese_sursa_adresa_id_adrese_id_fk"
    FOREIGN KEY ("sursa_adresa_id") REFERENCES "public"."adrese"("id")
    ON DELETE set null ON UPDATE no action;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "adrese_user_id_idx" ON "adrese" USING btree ("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "adrese_user_default_unique" ON "adrese" USING btree ("user_id") WHERE "adrese"."tip" = 'user' AND "adrese"."este_default" = true;

ALTER TABLE "comenzi" ADD COLUMN IF NOT EXISTS "adresa_id" integer;

DO $$
BEGIN
  IF to_regclass('public.adrese_comenzi') IS NOT NULL THEN
    CREATE TEMP TABLE _tmp_adrese_map (
      old_id integer NOT NULL,
      comanda_id integer NOT NULL,
      new_id integer NOT NULL
    ) ON COMMIT DROP;

    WITH src AS (
      SELECT
        ac.id AS old_id,
        ac.comanda_id,
        ac.oras,
        ac.strada,
        ac.regiune,
        ac.cod_postal,
        ac.tara
      FROM adrese_comenzi ac
      ORDER BY ac.id
    ),
    ins AS (
      INSERT INTO adrese (
        tip,
        oras,
        strada,
        regiune,
        cod_postal,
        tara,
        este_default,
        locked_at
      )
      SELECT
        'snapshot',
        src.oras,
        src.strada,
        src.regiune,
        src.cod_postal,
        COALESCE(src.tara, 'MD'),
        false,
        now()
      FROM src
      RETURNING id
    ),
    src_num AS (
      SELECT old_id, comanda_id, row_number() OVER (ORDER BY old_id) AS rn
      FROM src
    ),
    ins_num AS (
      SELECT id AS new_id, row_number() OVER (ORDER BY id) AS rn
      FROM ins
    )
    INSERT INTO _tmp_adrese_map (old_id, comanda_id, new_id)
    SELECT src_num.old_id, src_num.comanda_id, ins_num.new_id
    FROM src_num
    INNER JOIN ins_num ON ins_num.rn = src_num.rn;

    UPDATE comenzi c
    SET adresa_id = m.new_id
    FROM _tmp_adrese_map m
    WHERE c.id = m.comanda_id
      AND c.adresa_id IS NULL;
  END IF;
END $$;

DO $$
DECLARE fallback_adresa_id integer;
BEGIN
  IF EXISTS (SELECT 1 FROM comenzi WHERE adresa_id IS NULL) THEN
    INSERT INTO adrese (
      tip,
      oras,
      strada,
      tara,
      este_default,
      locked_at
    )
    VALUES (
      'snapshot',
      'Necunoscut',
      'Necunoscut',
      'MD',
      false,
      now()
    )
    RETURNING id INTO fallback_adresa_id;

    UPDATE comenzi
    SET adresa_id = fallback_adresa_id
    WHERE adresa_id IS NULL;
  END IF;
END $$;

ALTER TABLE "comenzi" ALTER COLUMN "adresa_id" SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'comenzi_adresa_id_adrese_id_fk'
  ) THEN
    ALTER TABLE "comenzi"
    ADD CONSTRAINT "comenzi_adresa_id_adrese_id_fk"
    FOREIGN KEY ("adresa_id") REFERENCES "public"."adrese"("id")
    ON DELETE restrict ON UPDATE no action;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "comenzi_adresa_id_idx" ON "comenzi" USING btree ("adresa_id");

DO $$
BEGIN
  IF to_regclass('public.adrese_comenzi') IS NOT NULL THEN
    DROP TABLE adrese_comenzi;
  END IF;
END $$;

ALTER TABLE "atribute"
ADD COLUMN IF NOT EXISTS "tip_valoare" "tip_valoare_atribut" NOT NULL DEFAULT 'text',
ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;

ALTER TABLE "valori_atribute"
ADD COLUMN IF NOT EXISTS "eticheta" varchar(120),
ADD COLUMN IF NOT EXISTS "unitate" varchar(20),
ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;

UPDATE "valori_atribute"
SET "eticheta" = COALESCE(NULLIF(TRIM("eticheta"), ''), "valoare")
WHERE "eticheta" IS NULL OR TRIM("eticheta") = '';

ALTER TABLE "valori_atribute" ALTER COLUMN "eticheta" SET NOT NULL;

ALTER TABLE "atribute" DROP CONSTRAINT IF EXISTS "atribute_nume_unique";
ALTER TABLE "atribute" DROP CONSTRAINT IF EXISTS "atribute_slug_unique";
ALTER TABLE "valori_atribute" DROP CONSTRAINT IF EXISTS "valori_atribute_atribut_id_slug_unique";

CREATE UNIQUE INDEX IF NOT EXISTS "atribute_nume_unique" ON "atribute" USING btree ("nume") WHERE "atribute"."deleted_at" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "atribute_slug_unique" ON "atribute" USING btree ("slug") WHERE "atribute"."deleted_at" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "valori_atribute_atribut_id_slug_unique" ON "valori_atribute" USING btree ("atribut_id", "slug") WHERE "valori_atribute"."deleted_at" IS NULL;
