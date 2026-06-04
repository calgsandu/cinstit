import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  branduri,
  categorii,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import {
  createBrand,
  saveVariantPrice,
  adjustVariantStock,
} from "@/features/catalog/server";
import type { MappedProduct } from "@/features/admin-products/import/ultra-mapping";

export type ImportOutcome = "created" | "updated";

async function ensureUniqueSlug(
  table: typeof produse | typeof varianteProduse | typeof categorii,
  base: string,
  excludeId?: number,
): Promise<string> {
  let candidate = base || "item";
  let suffix = 1;
  for (;;) {
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(
        and(
          eq(table.slug, candidate),
          excludeId ? sql`${table.id} <> ${excludeId}` : sql`true`,
        ),
      )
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
  const [existing] = await db
    .select({ id: categorii.id })
    .from(categorii)
    .where(and(eq(categorii.slug, slug), isNull(categorii.deletedAt)))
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

async function setStandardPrice(variantId: number, valoare: number) {
  if (valoare <= 0) return; // preturi check requires valoare > 0
  await saveVariantPrice({
    variantId,
    tip: "standard",
    valoare,
    valuta: "MDL",
    validDin: new Date().toISOString(),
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

export async function upsertDraftProduct(
  mapped: MappedProduct,
): Promise<ImportOutcome> {
  const brandId = await findOrCreateBrand(mapped.brandName, mapped.brandSlug);
  const categoryId = await findOrCreateCategory(
    mapped.categoryName,
    mapped.categorySlug,
  );

  const [existingVariant] = await db
    .select({ id: varianteProduse.id, produsId: varianteProduse.produsId })
    .from(varianteProduse)
    .where(
      and(
        eq(varianteProduse.sku, mapped.ultraCode),
        isNull(varianteProduse.deletedAt),
      ),
    )
    .limit(1);

  if (existingVariant) {
    await db
      .update(produse)
      .set({ nume: mapped.productName, brandId, categorieId: categoryId })
      .where(eq(produse.id, existingVariant.produsId));
    await db
      .update(varianteProduse)
      .set({ nume: mapped.productName })
      .where(eq(varianteProduse.id, existingVariant.id));
    await setStandardPrice(existingVariant.id, mapped.priceMdl);
    await setImportStock(existingVariant.id, mapped.quantity);
    return "updated";
  }

  const productSlug = await ensureUniqueSlug(produse, mapped.productSlug);
  const [createdProduct] = await db
    .insert(produse)
    .values({
      nume: mapped.productName,
      slug: productSlug,
      descriere: null,
      brandId,
      categorieId: categoryId,
    })
    .returning({ id: produse.id });
  if (!createdProduct) {
    throw new Error(`Nu s-a putut crea produsul ${mapped.ultraCode}.`);
  }

  const variantSlug = await ensureUniqueSlug(varianteProduse, mapped.productSlug);
  const [createdVariant] = await db
    .insert(varianteProduse)
    .values({
      produsId: createdProduct.id,
      nume: mapped.productName,
      slug: variantSlug,
      sku: mapped.ultraCode,
      esteActiva: false, // draft
    })
    .returning({ id: varianteProduse.id });
  if (!createdVariant) {
    throw new Error(`Nu s-a putut crea varianta ${mapped.ultraCode}.`);
  }

  await setStandardPrice(createdVariant.id, mapped.priceMdl);
  await setImportStock(createdVariant.id, mapped.quantity);
  return "created";
}
