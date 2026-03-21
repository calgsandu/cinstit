DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'tip_mutatie_publica'
      AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."tip_mutatie_publica" AS ENUM('rate_limit', 'idempotency');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "jurnal_mutatii_publice" (
  "id" serial PRIMARY KEY NOT NULL,
  "scope" varchar(100) NOT NULL,
  "action" varchar(120) NOT NULL,
  "entry_type" "tip_mutatie_publica" NOT NULL,
  "client_key_hash" varchar(64) NOT NULL,
  "rate_limit_key" varchar(120) DEFAULT 'global' NOT NULL,
  "fingerprint" varchar(64),
  "created_at" timestamp with time zone DEFAULT now(),
  "expires_at" timestamp with time zone NOT NULL
);

CREATE INDEX IF NOT EXISTS "jurnal_mutatii_publice_expires_at_idx"
  ON "jurnal_mutatii_publice" USING btree ("expires_at");

CREATE INDEX IF NOT EXISTS "jurnal_mutatii_publice_rate_limit_client_idx"
  ON "jurnal_mutatii_publice" USING btree (
    "entry_type",
    "scope",
    "action",
    "client_key_hash",
    "created_at"
  );

CREATE INDEX IF NOT EXISTS "jurnal_mutatii_publice_rate_limit_global_idx"
  ON "jurnal_mutatii_publice" USING btree (
    "entry_type",
    "scope",
    "action",
    "rate_limit_key",
    "created_at"
  );

CREATE UNIQUE INDEX IF NOT EXISTS "jurnal_mutatii_publice_fingerprint_unique"
  ON "jurnal_mutatii_publice" USING btree ("scope", "action", "fingerprint")
  WHERE "jurnal_mutatii_publice"."entry_type" = 'idempotency'
    AND "jurnal_mutatii_publice"."fingerprint" IS NOT NULL;
