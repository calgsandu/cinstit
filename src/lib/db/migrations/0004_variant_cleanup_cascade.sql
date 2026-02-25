ALTER TABLE "iteme_cos" DROP CONSTRAINT IF EXISTS "iteme_cos_varianta_produs_id_variante_produse_id_fk";
ALTER TABLE "iteme_cos"
  ADD CONSTRAINT "iteme_cos_varianta_produs_id_variante_produse_id_fk"
  FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id")
  ON DELETE cascade ON UPDATE no action;

ALTER TABLE "dorinte_items" DROP CONSTRAINT IF EXISTS "dorinte_items_varianta_produs_id_variante_produse_id_fk";
ALTER TABLE "dorinte_items"
  ADD CONSTRAINT "dorinte_items_varianta_produs_id_variante_produse_id_fk"
  FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id")
  ON DELETE cascade ON UPDATE no action;
