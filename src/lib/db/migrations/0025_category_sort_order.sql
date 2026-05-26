ALTER TABLE "categorii" ADD COLUMN "sort_order" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "subcategorii" ADD COLUMN "sort_order" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
WITH ordered AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "nume") - 1 AS rn FROM "categorii"
)
UPDATE "categorii" SET "sort_order" = ordered.rn FROM ordered WHERE "categorii"."id" = ordered.id;
--> statement-breakpoint
WITH ordered AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "categorie_id" ORDER BY "nume") - 1 AS rn FROM "subcategorii"
)
UPDATE "subcategorii" SET "sort_order" = ordered.rn FROM ordered WHERE "subcategorii"."id" = ordered.id;
--> statement-breakpoint
CREATE INDEX "categorii_sort_order_idx" ON "categorii" USING btree ("sort_order");
--> statement-breakpoint
CREATE INDEX "subcategorii_categorie_id_sort_order_idx" ON "subcategorii" USING btree ("categorie_id","sort_order");
