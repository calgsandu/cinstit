CREATE TABLE "setari_storefront" (
  "id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
  "show_default_hero" boolean NOT NULL DEFAULT true,
  "updated_at" timestamp with time zone DEFAULT now(),
  CONSTRAINT "setari_storefront_singleton" CHECK ("id" = 1)
);

INSERT INTO "setari_storefront" ("id", "show_default_hero") VALUES (1, true)
ON CONFLICT ("id") DO NOTHING;
