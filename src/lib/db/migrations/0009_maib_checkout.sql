ALTER TYPE "public"."status_plata" ADD VALUE IF NOT EXISTS 'in_asteptare';
ALTER TYPE "public"."status_plata" ADD VALUE IF NOT EXISTS 'procesare';
ALTER TYPE "public"."status_plata" ADD VALUE IF NOT EXISTS 'autorizata';
ALTER TYPE "public"."status_plata" ADD VALUE IF NOT EXISTS 'expirata';
ALTER TYPE "public"."status_plata" ADD VALUE IF NOT EXISTS 'rambursata';
ALTER TYPE "public"."status_plata" ADD VALUE IF NOT EXISTS 'suspecta';

ALTER TABLE "comenzi" ADD COLUMN IF NOT EXISTS "public_id" varchar(64);
ALTER TABLE "comenzi" ADD COLUMN IF NOT EXISTS "checkout_owner_id" text;

UPDATE "comenzi"
SET "public_id" = md5(random()::text || clock_timestamp()::text || "id"::text)
WHERE "public_id" IS NULL;

UPDATE "comenzi"
SET "checkout_owner_id" = "user_id"
WHERE "checkout_owner_id" IS NULL
  AND "user_id" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "comenzi_checkout_owner_id_idx"
  ON "comenzi" ("checkout_owner_id");

CREATE UNIQUE INDEX IF NOT EXISTS "comenzi_public_id_unique"
  ON "comenzi" ("public_id")
  WHERE "public_id" IS NOT NULL;

ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "provider" varchar(50) DEFAULT 'maib';
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "idempotency_key" varchar(64);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "provider_pay_id" varchar(64);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "provider_order_id" varchar(64);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "currency" varchar(3) DEFAULT 'MDL';
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "client_ip" varchar(64);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "pay_url" text;
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "gateway_status" varchar(32);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "gateway_status_code" varchar(32);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "gateway_status_message" varchar(255);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "three_ds" varchar(32);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "rrn" varchar(32);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "approval" varchar(32);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "card_number_masked" varchar(32);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "callback_signature" varchar(128);
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "signature_verified_at" timestamp with time zone;
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "last_callback_at" timestamp with time zone;
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "last_synced_at" timestamp with time zone;
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "processed_at" timestamp with time zone;
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "refunded_at" timestamp with time zone;

UPDATE "plati" SET "provider" = 'maib' WHERE "provider" IS NULL;
UPDATE "plati" SET "currency" = 'MDL' WHERE "currency" IS NULL;

ALTER TABLE "plati" ALTER COLUMN "provider" SET DEFAULT 'maib';
ALTER TABLE "plati" ALTER COLUMN "provider" SET NOT NULL;
ALTER TABLE "plati" ALTER COLUMN "currency" SET DEFAULT 'MDL';
ALTER TABLE "plati" ALTER COLUMN "currency" SET NOT NULL;

CREATE INDEX IF NOT EXISTS "plati_status_created_at_idx"
  ON "plati" ("status", "created_at");

CREATE INDEX IF NOT EXISTS "plati_provider_pay_id_idx"
  ON "plati" ("provider_pay_id");

CREATE UNIQUE INDEX IF NOT EXISTS "plati_idempotency_key_unique"
  ON "plati" ("idempotency_key")
  WHERE "idempotency_key" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "plati_provider_pay_id_unique"
  ON "plati" ("provider_pay_id")
  WHERE "provider_pay_id" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "evenimente_plata" (
  "id" serial PRIMARY KEY NOT NULL,
  "plata_id" integer,
  "provider" varchar(50) DEFAULT 'maib' NOT NULL,
  "event_type" varchar(32) DEFAULT 'callback' NOT NULL,
  "event_key" varchar(128) NOT NULL,
  "provider_pay_id" varchar(64),
  "signature_valida" boolean DEFAULT false NOT NULL,
  "source_ip" varchar(64),
  "payload" text NOT NULL,
  "processing_note" text,
  "processed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now(),
  CONSTRAINT "evenimente_plata_plata_id_plati_id_fk"
    FOREIGN KEY ("plata_id") REFERENCES "public"."plati"("id")
    ON DELETE set null
);

CREATE INDEX IF NOT EXISTS "evenimente_plata_plata_id_idx"
  ON "evenimente_plata" ("plata_id");

CREATE INDEX IF NOT EXISTS "evenimente_plata_provider_pay_id_idx"
  ON "evenimente_plata" ("provider_pay_id");

CREATE UNIQUE INDEX IF NOT EXISTS "evenimente_plata_event_key_unique"
  ON "evenimente_plata" ("event_key");
