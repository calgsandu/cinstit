import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  branduri,
  categorii,
  imaginiProduse,
  preturi,
  produse,
  subcategorii,
  varianteProduse,
} from "@/lib/db/schema";
// Direct din products.ts: barrel-ul @/features/catalog/server trage componente
// client (CSS react-toastify) pe care tsx nu le poate incarca.
import { createBrand, adjustVariantStock } from "@/features/catalog/server/products";
import type { MappedProduct } from "@/features/admin-products/import/ultra-mapping";

export type ImportOutcome = "created" | "attached" | "updated" | "skipped" | "duplicate";

// Aceeasi regula ca la unirea din 2026-09-23: numele produsului-parinte e numele
// variantei fara ultimul segment dupa virgula (culoarea) si fara „8GB/256GB".
export const variantBaseName = (name: string) =>
  name
    .replace(/,[^,]*$/, "")
    .replace(/,?\s*\d+\s*GB\s*\/\s*\d+\s*(GB|TB)/gi, "")
    .trim();

async function ensureUniqueSlug(
  table: typeof produse | typeof varianteProduse | typeof categorii | typeof subcategorii,
  base: string,
): Promise<string> {
  let candidate = base || "item";
  let suffix = 1;
  for (;;) {
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.slug, candidate))
      .limit(1);
    if (rows.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function findOrCreateBrand(
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  const [existing] = await db
    .select({ id: branduri.id })
    .from(branduri)
    .where(and(eq(branduri.slug, slug), isNull(branduri.deletedAt)))
    .limit(1);
  if (existing) return existing.id;
  const created = await createBrand({ name, slug });
  return created.id;
}

export async function findOrCreateCategory(
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  // Match by NAME, not slug: a globally-unique slug bump (ensureUniqueSlug)
  // would otherwise make the search slug never match the created row, causing
  // a new category on every product.
  const [existing] = await db
    .select({ id: categorii.id })
    .from(categorii)
    .where(and(eq(categorii.nume, name), isNull(categorii.deletedAt)))
    .limit(1);
  if (existing) return existing.id;
  const uniqueSlug = await ensureUniqueSlug(categorii, slug);
  const [created] = await db
    .insert(categorii)
    .values({ nume: name, slug: uniqueSlug })
    .returning({ id: categorii.id });
  if (!created) throw new Error(`Nu s-a putut crea categoria ${name}.`);
  return created.id;
}

export async function findOrCreateSubcategory(
  parentCategoryId: number,
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  // Match by NAME within the parent category (see findOrCreateCategory note).
  const [existing] = await db
    .select({ id: subcategorii.id })
    .from(subcategorii)
    .where(
      and(
        eq(subcategorii.categorieId, parentCategoryId),
        eq(subcategorii.nume, name),
        isNull(subcategorii.deletedAt),
      ),
    )
    .limit(1);
  if (existing) return existing.id;
  const uniqueSlug = await ensureUniqueSlug(subcategorii, slug);
  const [created] = await db
    .insert(subcategorii)
    .values({ categorieId: parentCategoryId, nume: name, slug: uniqueSlug })
    .returning({ id: subcategorii.id });
  if (!created) throw new Error(`Nu s-a putut crea subcategoria ${name}.`);
  return created.id;
}

type PriceTip = "standard" | "reducere" | "promo";

// Upsert the single open price of a given type, or close it when valoare<=0.
async function setOpenPrice(
  variantId: number,
  tip: PriceTip,
  valoare: number,
) {
  const [openPrice] = await db
    .select({ id: preturi.id })
    .from(preturi)
    .where(
      and(
        eq(preturi.variantaProdusId, variantId),
        eq(preturi.tip, tip),
        isNull(preturi.validPana),
      ),
    )
    .limit(1);

  if (valoare <= 0) {
    // No such price: close any existing open one (preturi.valoare must be > 0).
    if (openPrice) {
      await db
        .update(preturi)
        .set({ validPana: new Date().toISOString() })
        .where(eq(preturi.id, openPrice.id));
    }
    return;
  }

  const value = String(valoare);
  if (openPrice) {
    await db
      .update(preturi)
      .set({ valoare: value, valuta: "MDL" })
      .where(eq(preturi.id, openPrice.id));
    return;
  }
  await db.insert(preturi).values({
    variantaProdusId: variantId,
    valoare: value,
    valuta: "MDL",
    tip,
  });
}

async function setImportStock(variantId: number, targetQuantity: number) {
  const [latest] = await db
    .select({ stocActual: administrareStock.stocActual })
    .from(administrareStock)
    .where(eq(administrareStock.variantaProdusId, variantId))
    .orderBy(desc(administrareStock.createdAt))
    .limit(1);
  const current = latest?.stocActual ?? 0;
  const delta = targetQuantity - current;
  if (delta === 0) return; // adjustVariantStock requires a non-zero delta
  await adjustVariantStock({
    variantId,
    delta,
    motiv: "import",
    nota: "Import B2B Ultra",
  });
}

async function insertImages(
  variantId: number,
  urls: string[],
  altBase: string,
) {
  if (urls.length === 0) return;
  await db.insert(imaginiProduse).values(
    urls.map((url, index) => ({
      variantaProdusId: variantId,
      url,
      alt: `${altBase} ${index + 1}`.slice(0, 255),
      estePrincipala: index === 0,
    })),
  );
}

export async function upsertDraftProduct(
  mapped: MappedProduct,
  opts: { skipExisting?: boolean } = {},
): Promise<ImportOutcome> {
  // Match by SKU = Ultra ultra_code. SKU is uniquely indexed, and Ultra codes
  // are numeric while existing Cinstit SKUs are not (verified zero overlap), so
  // this never touches the shop's own products. Matching regardless of
  // este_activa is required: a previously-imported variant that has since been
  // activated must still be updated, not re-inserted (which would violate the
  // unique SKU index). Checked first so --skip-existing resumes cheaply.
  //
  // Includem si variantele sterse: dublurile scoase intentionat (acelasi nume,
  // alt cod Ultra) ar fi recreate la fiecare import, iar insertul ar cadea
  // oricum pe indexul unic de SKU.
  const [existingVariant] = await db
    .select({
      id: varianteProduse.id,
      produsId: varianteProduse.produsId,
      esteActiva: varianteProduse.esteActiva,
      deletedAt: varianteProduse.deletedAt,
    })
    .from(varianteProduse)
    .where(eq(varianteProduse.sku, mapped.ultraCode))
    .limit(1);

  if (existingVariant?.deletedAt) return "skipped";

  // --skip-existing skips only ACTIVE products (already correctly priced). Draft
  // ones are re-processed so stragglers (imported before fixed_price logic) get
  // their retail price + activation applied.
  if (existingVariant && opts.skipExisting && existingVariant.esteActiva) {
    return "skipped";
  }

  const brandId = await findOrCreateBrand(mapped.brandName, mapped.brandSlug);
  const topCategoryId = await findOrCreateCategory(
    mapped.topCategoryName,
    mapped.topCategorySlug,
  );
  const subCategoryId = topCategoryId
    ? await findOrCreateSubcategory(
        topCategoryId,
        mapped.subCategoryName,
        mapped.subCategorySlug,
      )
    : null;

  if (existingVariant) {
    // Un produs cu mai multe variante (unit din culori/memorii) are numele si
    // descrierea lui; numele complet al variantei nu mai urca pe produs.
    const [{ liveVariants }] = await db
      .select({ liveVariants: sql<number>`count(*)::int` })
      .from(varianteProduse)
      .where(
        and(
          eq(varianteProduse.produsId, existingVariant.produsId),
          isNull(varianteProduse.deletedAt),
        ),
      );
    if (liveVariants === 1) {
      await db
        .update(produse)
        .set({
          nume: mapped.productName,
          descriere: mapped.description,
          brandId,
          categorieId: topCategoryId,
          subcategorieId: subCategoryId,
        })
        .where(eq(produse.id, existingVariant.produsId));
    }
    await db
      .update(varianteProduse)
      .set({ nume: mapped.productName, esteActiva: mapped.active })
      .where(eq(varianteProduse.id, existingVariant.id));
    await setOpenPrice(existingVariant.id, "standard", mapped.priceMdl);
    await setOpenPrice(existingVariant.id, "reducere", 0); // promo not used: close any existing
    await setImportStock(existingVariant.id, mapped.quantity);
    // Images left untouched on update (admin may have curated them).
    return "updated";
  }

  // Acelasi nume ca o varianta vie = acelasi produs sub alt cod Ultra.
  const [sameName] = await db
    .select({ id: varianteProduse.id })
    .from(varianteProduse)
    .where(
      and(
        sql`lower(${varianteProduse.nume}) = lower(${mapped.productName})`,
        isNull(varianteProduse.deletedAt),
      ),
    )
    .limit(1);
  if (sameName) return "duplicate";

  const variantSlug = await ensureUniqueSlug(varianteProduse, mapped.productSlug);

  // O culoare/memorie noua a unui produs deja unit devine varianta lui.
  const baseName = variantBaseName(mapped.productName);
  const [parent] =
    baseName && baseName !== mapped.productName
      ? await db
          .select({ id: produse.id })
          .from(produse)
          .where(
            and(
              eq(produse.nume, baseName),
              brandId === null ? sql`${produse.brandId} is null` : eq(produse.brandId, brandId),
              subCategoryId === null
                ? sql`${produse.subcategorieId} is null`
                : eq(produse.subcategorieId, subCategoryId),
              isNull(produse.deletedAt),
            ),
          )
          .limit(1)
      : [];
  if (parent) {
    const [attached] = await db
      .insert(varianteProduse)
      .values({
        produsId: parent.id,
        nume: mapped.productName,
        slug: variantSlug,
        sku: mapped.ultraCode,
        esteActiva: mapped.active,
      })
      .returning({ id: varianteProduse.id });
    if (!attached) throw new Error(`Nu s-a putut crea varianta ${mapped.ultraCode}.`);
    await setOpenPrice(attached.id, "standard", mapped.priceMdl);
    await setImportStock(attached.id, mapped.quantity);
    await insertImages(attached.id, mapped.imageUrls, mapped.productName);
    return "attached";
  }

  const productSlug = await ensureUniqueSlug(produse, mapped.productSlug);

  // Create product + variant atomically so a failed variant insert can never
  // leave an orphan product (the original cause of "products without variant").
  const createdVariantId = await db.transaction(async (tx) => {
    const [createdProduct] = await tx
      .insert(produse)
      .values({
        nume: mapped.productName,
        slug: productSlug,
        descriere: mapped.description,
        brandId,
        categorieId: topCategoryId,
        subcategorieId: subCategoryId,
      })
      .returning({ id: produse.id });
    if (!createdProduct) {
      throw new Error(`Nu s-a putut crea produsul ${mapped.ultraCode}.`);
    }
    const [createdVariant] = await tx
      .insert(varianteProduse)
      .values({
        produsId: createdProduct.id,
        nume: mapped.productName,
        slug: variantSlug,
        sku: mapped.ultraCode,
        esteActiva: mapped.active, // active when Ultra provides a retail price
      })
      .returning({ id: varianteProduse.id });
    if (!createdVariant) {
      throw new Error(`Nu s-a putut crea varianta ${mapped.ultraCode}.`);
    }
    return createdVariant.id;
  });

  await setOpenPrice(createdVariantId, "standard", mapped.priceMdl);
  await setOpenPrice(createdVariantId, "reducere", 0); // promo not used
  await setImportStock(createdVariantId, mapped.quantity);
  await insertImages(createdVariantId, mapped.imageUrls, mapped.productName);
  return "created";
}
