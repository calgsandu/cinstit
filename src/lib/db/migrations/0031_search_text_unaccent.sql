-- Cautarea scoate diacriticele din query in JS (normalizeText), dar search_text
-- le pastra, deci "incarcator" nu prindea "încărcător" decat prin slug.
-- translate() in loc de extensia unaccent: fara extensie noua pe server, iar
-- lista acopera romana plus accentele care apar in numele de branduri.

CREATE OR REPLACE FUNCTION "refresh_variante_search_text"(target_ids integer[]) RETURNS void LANGUAGE sql AS $$
  UPDATE "variante_produse" v
     SET "search_text" = translate(
       lower(concat_ws(' ', v."nume", p."nume", b."nume", c."nume", s."nume", v."slug", v."sku")),
       'ăâîșşțţáàäéèëíïóòöúùüçñ',
       'aaissttaaaeeeiiooouuucn'
     )
    FROM "produse" p
    LEFT JOIN "branduri" b ON b."id" = p."brand_id"
    LEFT JOIN "categorii" c ON c."id" = p."categorie_id"
    LEFT JOIN "subcategorii" s ON s."id" = p."subcategorie_id"
   WHERE p."id" = v."produs_id" AND (target_ids IS NULL OR v."id" = ANY(target_ids));
$$;
--> statement-breakpoint
SELECT "refresh_variante_search_text"(NULL);
