ALTER TABLE "variante_produse"
ADD COLUMN "nume" varchar(255);

UPDATE "variante_produse"
SET "nume" = trim(regexp_replace(initcap(replace("slug", '-', ' ')), '\\s+', ' ', 'g'))
WHERE "nume" IS NULL;

ALTER TABLE "variante_produse"
ALTER COLUMN "nume" SET NOT NULL;
