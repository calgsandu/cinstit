import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  atribute,
  produse,
  subcategoriiAtribute,
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import type { MappedAttribute } from "@/features/admin-products/import/ultra-mapping";

export type AttrImportOutcome = "linked" | "skipped" | "missing";

const NAME_MAX = 255;
const SLUG_MAX = 255;
const VALUE_MAX = 255;
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s);
const norm = (s: string) => s.trim().toLowerCase();

// In-process caches: attributes/values are shared across products, so caching
// the normalized lookups avoids re-querying for every product.
const attrCache = new Map<string, number>(); // normalized name -> attribute id
const valueCache = new Map<string, number>(); // `${attrId}:${slug}` -> value id

async function ensureUniqueAttrSlug(base: string): Promise<string> {
  let candidate = cut(base || "atribut", SLUG_MAX);
  let suffix = 1;
  for (;;) {
    const [row] = await db
      .select({ id: atribute.id })
      .from(atribute)
      .where(eq(atribute.slug, candidate))
      .limit(1);
    if (!row) return candidate;
    suffix += 1;
    candidate = cut(`${base}-${suffix}`, SLUG_MAX);
  }
}

// Reuse an existing attribute (matched case/space-insensitively by name) or
// create it. Never duplicates an attribute the shop already curated.
async function findOrCreateAttribute(a: MappedAttribute): Promise<number> {
  const key = norm(a.attrName);
  const cached = attrCache.get(key);
  if (cached) return cached;

  const [existing] = await db
    .select({ id: atribute.id })
    .from(atribute)
    .where(
      and(
        sql`lower(trim(${atribute.nume})) = ${key}`,
        isNull(atribute.deletedAt),
      ),
    )
    .limit(1);
  if (existing) {
    attrCache.set(key, existing.id);
    return existing.id;
  }

  const slug = await ensureUniqueAttrSlug(a.attrSlug);
  const [created] = await db
    .insert(atribute)
    .values({ nume: cut(a.attrName, NAME_MAX), slug, tipValoare: a.tipValoare })
    .returning({ id: atribute.id });
  if (!created) throw new Error(`Nu s-a putut crea atributul ${a.attrName}.`);
  attrCache.set(key, created.id);
  return created.id;
}

// Reuse an existing value (matched by attribute + slug) or create it.
async function findOrCreateValue(
  atributId: number,
  a: MappedAttribute,
): Promise<number> {
  const slug = cut(a.valueSlug, SLUG_MAX);
  const key = `${atributId}:${slug}`;
  const cached = valueCache.get(key);
  if (cached) return cached;

  const [existing] = await db
    .select({ id: valoriAtribute.id })
    .from(valoriAtribute)
    .where(
      and(
        eq(valoriAtribute.atributId, atributId),
        eq(valoriAtribute.slug, slug),
        isNull(valoriAtribute.deletedAt),
      ),
    )
    .limit(1);
  if (existing) {
    valueCache.set(key, existing.id);
    return existing.id;
  }

  const label = cut(a.valueLabel, VALUE_MAX);
  const [created] = await db
    .insert(valoriAtribute)
    .values({ atributId, eticheta: label, valoare: label, slug })
    .returning({ id: valoriAtribute.id });
  if (!created) throw new Error(`Nu s-a putut crea valoarea ${a.valueLabel}.`);
  valueCache.set(key, created.id);
  return created.id;
}

async function linkVariantAttribute(
  variantId: number,
  atributId: number,
  valoareAtributId: number,
) {
  const [existing] = await db
    .select({ id: varianteProduseAtribute.id, valoareAtributId: varianteProduseAtribute.valoareAtributId })
    .from(varianteProduseAtribute)
    .where(
      and(
        eq(varianteProduseAtribute.variantaProdusId, variantId),
        eq(varianteProduseAtribute.atributId, atributId),
      ),
    )
    .limit(1);
  if (existing) {
    if (existing.valoareAtributId !== valoareAtributId) {
      await db
        .update(varianteProduseAtribute)
        .set({ valoareAtributId })
        .where(eq(varianteProduseAtribute.id, existing.id));
    }
    return;
  }
  await db
    .insert(varianteProduseAtribute)
    .values({ variantaProdusId: variantId, atributId, valoareAtributId });
}

const subcatLinkCache = new Set<string>(); // `${subcatId}:${attrId}`
async function linkSubcategoryAttribute(subcatId: number, atributId: number) {
  const key = `${subcatId}:${atributId}`;
  if (subcatLinkCache.has(key)) return;
  const [existing] = await db
    .select({ id: subcategoriiAtribute.id })
    .from(subcategoriiAtribute)
    .where(
      and(
        eq(subcategoriiAtribute.subcategorieId, subcatId),
        eq(subcategoriiAtribute.atributId, atributId),
      ),
    )
    .limit(1);
  if (!existing) {
    await db
      .insert(subcategoriiAtribute)
      .values({ subcategorieId: subcatId, atributId });
  }
  subcatLinkCache.add(key);
}

// Apply a product's attributes to its existing (already-imported) variant.
// Matches the variant by SKU = ultra_code. Reuses attributes/values, links the
// variant to each, and links the variant's subcategory to the attribute so it
// becomes a storefront filter.
export async function upsertVariantAttributes(
  ultraCode: string,
  attributes: MappedAttribute[],
  opts: { skipExisting?: boolean } = {},
): Promise<AttrImportOutcome> {
  const [variant] = await db
    .select({
      id: varianteProduse.id,
      subcategorieId: produse.subcategorieId,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        eq(varianteProduse.sku, ultraCode),
        isNull(varianteProduse.deletedAt),
      ),
    )
    .limit(1);

  if (!variant) return "missing"; // product not imported yet
  if (attributes.length === 0) return "skipped";

  if (opts.skipExisting) {
    const [hasAttrs] = await db
      .select({ id: varianteProduseAtribute.id })
      .from(varianteProduseAtribute)
      .where(eq(varianteProduseAtribute.variantaProdusId, variant.id))
      .limit(1);
    if (hasAttrs) return "skipped";
  }

  for (const a of attributes) {
    const atributId = await findOrCreateAttribute(a);
    const valoareId = await findOrCreateValue(atributId, a);
    await linkVariantAttribute(variant.id, atributId, valoareId);
    if (variant.subcategorieId) {
      await linkSubcategoryAttribute(variant.subcategorieId, atributId);
    }
  }
  return "linked";
}
