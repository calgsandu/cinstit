CREATE TABLE "campanii_hero" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" varchar(255) NOT NULL,
  "desktop_image_url" varchar(2048),
  "mobile_image_url" varchar(2048),
  "starts_at" timestamp with time zone NOT NULL,
  "ends_at" timestamp with time zone NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_enabled" boolean DEFAULT true NOT NULL,
  "created_by" text,
  "created_at" timestamp with time zone DEFAULT now(),
  "updated_at" timestamp with time zone DEFAULT now(),
  CONSTRAINT "campanii_hero_has_image" CHECK ("campanii_hero"."desktop_image_url" is not null or "campanii_hero"."mobile_image_url" is not null),
  CONSTRAINT "campanii_hero_valid_interval" CHECK ("campanii_hero"."ends_at" >= "campanii_hero"."starts_at")
);

CREATE INDEX "campanii_hero_is_enabled_starts_at_idx" ON "campanii_hero" USING btree ("is_enabled","starts_at");
CREATE INDEX "campanii_hero_sort_order_idx" ON "campanii_hero" USING btree ("sort_order");
