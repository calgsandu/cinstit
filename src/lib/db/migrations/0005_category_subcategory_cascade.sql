ALTER TABLE "subcategorii" DROP CONSTRAINT IF EXISTS "subcategorii_categorie_id_categorii_id_fk";
ALTER TABLE "subcategorii"
  ADD CONSTRAINT "subcategorii_categorie_id_categorii_id_fk"
  FOREIGN KEY ("categorie_id") REFERENCES "public"."categorii"("id")
  ON DELETE cascade ON UPDATE no action;
