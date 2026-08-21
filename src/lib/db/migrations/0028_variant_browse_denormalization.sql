-- Rasfoirea unei categorii sorta 8.800 de randuri si cerea stocul curent printr-un
-- lateral pentru fiecare (465 ms pe "Computere"). Tinem categoria si stocul curent
-- direct pe varianta, sincronizate prin triggere, ca ordonarea sa iasa din index.

ALTER TABLE "variante_produse" ADD COLUMN IF NOT EXISTS "categorie_id" integer;
--> statement-breakpoint
ALTER TABLE "variante_produse" ADD COLUMN IF NOT EXISTS "stoc_curent" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE "variante_produse" v SET "categorie_id" = p."categorie_id"
FROM "produse" p WHERE p."id" = v."produs_id" AND v."categorie_id" IS DISTINCT FROM p."categorie_id";
--> statement-breakpoint
UPDATE "variante_produse" v SET "stoc_curent" = s."stoc_actual"
FROM (
  SELECT DISTINCT ON ("varianta_produs_id") "varianta_produs_id", "stoc_actual"
  FROM "administrare_stock"
  ORDER BY "varianta_produs_id", "created_at" DESC, "id" DESC
) s
WHERE s."varianta_produs_id" = v."id" AND v."stoc_curent" IS DISTINCT FROM s."stoc_actual";
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "varianta_sync_stoc_curent"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_id integer;
BEGIN
  target_id := COALESCE(NEW."varianta_produs_id", OLD."varianta_produs_id");
  UPDATE "variante_produse" v
     SET "stoc_curent" = COALESCE((
       SELECT st."stoc_actual" FROM "administrare_stock" st
       WHERE st."varianta_produs_id" = target_id
       ORDER BY st."created_at" DESC, st."id" DESC
       LIMIT 1
     ), 0)
   WHERE v."id" = target_id;
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "administrare_stock_sync_stoc_curent" ON "administrare_stock";
--> statement-breakpoint
CREATE TRIGGER "administrare_stock_sync_stoc_curent"
AFTER INSERT OR UPDATE OR DELETE ON "administrare_stock"
FOR EACH ROW EXECUTE FUNCTION "varianta_sync_stoc_curent"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "varianta_set_categorie_id"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT p."categorie_id" INTO NEW."categorie_id" FROM "produse" p WHERE p."id" = NEW."produs_id";
  RETURN NEW;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "variante_produse_set_categorie_id" ON "variante_produse";
--> statement-breakpoint
CREATE TRIGGER "variante_produse_set_categorie_id"
BEFORE INSERT OR UPDATE OF "produs_id" ON "variante_produse"
FOR EACH ROW EXECUTE FUNCTION "varianta_set_categorie_id"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "produs_propaga_categorie_id"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "variante_produse" SET "categorie_id" = NEW."categorie_id" WHERE "produs_id" = NEW."id";
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "produse_propaga_categorie_id" ON "produse";
--> statement-breakpoint
CREATE TRIGGER "produse_propaga_categorie_id"
AFTER UPDATE OF "categorie_id" ON "produse"
FOR EACH ROW WHEN (NEW."categorie_id" IS DISTINCT FROM OLD."categorie_id")
EXECUTE FUNCTION "produs_propaga_categorie_id"();
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "variante_produse_browse_idx" ON "variante_produse"
  ("categorie_id", (("stoc_curent" > 0)) DESC, "created_at" DESC NULLS LAST, "id" DESC)
  WHERE "deleted_at" IS NULL AND "este_activa";
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "variante_produse_top_live_idx" ON "variante_produse"
  ("created_at" DESC, "id" DESC)
  WHERE "deleted_at" IS NULL AND "este_activa" AND "este_top";
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "variante_produse_live_produs_idx" ON "variante_produse"
  ("produs_id", "created_at" DESC, "id" DESC)
  WHERE "deleted_at" IS NULL AND "este_activa";
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "produse_live_categorie_idx" ON "produse" ("categorie_id", "id")
  WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "produs_propaga_deleted_at"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "variante_produse" SET "deleted_at" = NEW."deleted_at"
   WHERE "produs_id" = NEW."id" AND "deleted_at" IS NULL;
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "produse_propaga_deleted_at" ON "produse";
--> statement-breakpoint
CREATE TRIGGER "produse_propaga_deleted_at"
AFTER UPDATE OF "deleted_at" ON "produse"
FOR EACH ROW WHEN (NEW."deleted_at" IS NOT NULL AND OLD."deleted_at" IS NULL)
EXECUTE FUNCTION "produs_propaga_deleted_at"();
