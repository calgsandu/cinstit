ALTER TABLE "cosuri"
  ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

UPDATE "cosuri"
SET "updated_at" = COALESCE("updated_at", "created_at", now());

ALTER TABLE "cosuri"
  ALTER COLUMN "updated_at" SET DEFAULT now();

ALTER TABLE "dorinte"
  ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

UPDATE "dorinte"
SET "updated_at" = COALESCE("updated_at", "created_at", now());

ALTER TABLE "dorinte"
  ALTER COLUMN "updated_at" SET DEFAULT now();

CREATE INDEX IF NOT EXISTS "cosuri_updated_at_idx"
  ON "cosuri" ("updated_at");

CREATE INDEX IF NOT EXISTS "dorinte_updated_at_idx"
  ON "dorinte" ("updated_at");
