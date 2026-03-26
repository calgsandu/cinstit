ALTER TABLE "produse" ADD COLUMN "categorie_id" integer;
--> statement-breakpoint
UPDATE "produse" AS "p"
SET "categorie_id" = "s"."categorie_id"
FROM "subcategorii" AS "s"
WHERE "p"."subcategorie_id" = "s"."id"
  AND "p"."categorie_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "produse_categorie_id_idx" ON "produse" USING btree ("categorie_id");
--> statement-breakpoint
ALTER TABLE "produse"
  ADD CONSTRAINT "produse_categorie_id_categorii_id_fk"
  FOREIGN KEY ("categorie_id") REFERENCES "public"."categorii"("id")
  ON DELETE restrict ON UPDATE no action;
