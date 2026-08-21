-- Cautarea rula 12-35 de `like '%token%'` peste 5 tabele = seq scan pe tot
-- catalogul la fiecare tasta (154 ms). Concatenam campurile cautabile intr-o
-- singura coloana pe varianta, tinuta in sinc de triggere, cu index GIN trigram.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
ALTER TABLE "variante_produse" ADD COLUMN IF NOT EXISTS "search_text" text NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "refresh_variante_search_text"(target_ids integer[]) RETURNS void LANGUAGE sql AS $$
  UPDATE "variante_produse" v
     SET "search_text" = lower(concat_ws(' ', v."nume", p."nume", b."nume", c."nume", s."nume", v."slug", v."sku"))
    FROM "produse" p
    LEFT JOIN "branduri" b ON b."id" = p."brand_id"
    LEFT JOIN "categorii" c ON c."id" = p."categorie_id"
    LEFT JOIN "subcategorii" s ON s."id" = p."subcategorie_id"
   WHERE p."id" = v."produs_id" AND (target_ids IS NULL OR v."id" = ANY(target_ids));
$$;
--> statement-breakpoint
SELECT "refresh_variante_search_text"(NULL);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "varianta_sync_search_text"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM "refresh_variante_search_text"(ARRAY[NEW."id"]);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "variante_produse_sync_search_text" ON "variante_produse";
--> statement-breakpoint
CREATE TRIGGER "variante_produse_sync_search_text"
AFTER INSERT OR UPDATE OF "nume", "slug", "sku", "produs_id" ON "variante_produse"
FOR EACH ROW EXECUTE FUNCTION "varianta_sync_search_text"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "produs_sync_search_text"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM "refresh_variante_search_text"(ARRAY(SELECT "id" FROM "variante_produse" WHERE "produs_id" = NEW."id"));
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "produse_sync_search_text" ON "produse";
--> statement-breakpoint
CREATE TRIGGER "produse_sync_search_text"
AFTER UPDATE OF "nume", "brand_id", "categorie_id", "subcategorie_id" ON "produse"
FOR EACH ROW EXECUTE FUNCTION "produs_sync_search_text"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "taxonomie_sync_search_text"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM "refresh_variante_search_text"(ARRAY(
    SELECT v."id" FROM "variante_produse" v JOIN "produse" p ON p."id" = v."produs_id"
     WHERE (TG_TABLE_NAME = 'branduri' AND p."brand_id" = NEW."id")
        OR (TG_TABLE_NAME = 'categorii' AND p."categorie_id" = NEW."id")
        OR (TG_TABLE_NAME = 'subcategorii' AND p."subcategorie_id" = NEW."id")
  ));
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "branduri_sync_search_text" ON "branduri";
--> statement-breakpoint
CREATE TRIGGER "branduri_sync_search_text" AFTER UPDATE OF "nume" ON "branduri"
FOR EACH ROW WHEN (NEW."nume" IS DISTINCT FROM OLD."nume") EXECUTE FUNCTION "taxonomie_sync_search_text"();
--> statement-breakpoint
DROP TRIGGER IF EXISTS "categorii_sync_search_text" ON "categorii";
--> statement-breakpoint
CREATE TRIGGER "categorii_sync_search_text" AFTER UPDATE OF "nume" ON "categorii"
FOR EACH ROW WHEN (NEW."nume" IS DISTINCT FROM OLD."nume") EXECUTE FUNCTION "taxonomie_sync_search_text"();
--> statement-breakpoint
DROP TRIGGER IF EXISTS "subcategorii_sync_search_text" ON "subcategorii";
--> statement-breakpoint
CREATE TRIGGER "subcategorii_sync_search_text" AFTER UPDATE OF "nume" ON "subcategorii"
FOR EACH ROW WHEN (NEW."nume" IS DISTINCT FROM OLD."nume") EXECUTE FUNCTION "taxonomie_sync_search_text"();
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "variante_produse_search_text_trgm_idx"
  ON "variante_produse" USING gin ("search_text" gin_trgm_ops);
