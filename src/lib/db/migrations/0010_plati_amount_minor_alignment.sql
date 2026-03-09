ALTER TABLE "plati" ADD COLUMN IF NOT EXISTS "amount_minor" integer;

UPDATE "plati"
SET "amount_minor" = round(coalesce("valoare", 0) * 100)::integer
WHERE "amount_minor" IS NULL;

ALTER TABLE "plati" ALTER COLUMN "amount_minor" SET NOT NULL;

UPDATE "plati"
SET "idempotency_key" = md5(random()::text || clock_timestamp()::text || "id"::text)
WHERE "idempotency_key" IS NULL;

ALTER TABLE "plati" ALTER COLUMN "idempotency_key" SET NOT NULL;
