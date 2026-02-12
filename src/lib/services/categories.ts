import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  atribute,
  categorii,
  produse,
  subcategorii,
  subcategoriiAtribute,
  varianteProduseAtribute,
  valoriAtribute,
} from "@/lib/db/schema";
import type { Attribute, Category } from "@/components/admin/categories/types";

export type CategoriesPageData = {
  categories: Category[];
  attributes: Attribute[];
};

type CategoryPayload = {
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
};

type SubcategoryPayload = {
  categoryId: number;
  name: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
};

type AttributePayload = {
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  values: { label: string; value: string; unit?: string; slug: string }[];
};

const normalizeOptional = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export const getCategoriesPageData = async (): Promise<CategoriesPageData> => {
  const [categoryRows, subcategoryRows, attributeRows, valueRows, links, productCounts] =
    await Promise.all([
      db.select().from(categorii),
      db.select().from(subcategorii),
      db.select().from(atribute).where(isNull(atribute.deletedAt)),
      db.select().from(valoriAtribute).where(isNull(valoriAtribute.deletedAt)),
      db.select().from(subcategoriiAtribute),
      db
        .select({
          subcategorieId: produse.subcategorieId,
          total: count(produse.id),
        })
        .from(produse)
        .where(isNull(produse.deletedAt))
        .groupBy(produse.subcategorieId),
    ]);

  const productCountBySubcategory = new Map<number, number>(
    productCounts.map((item) => [item.subcategorieId, Number(item.total)]),
  );

  const attributeValuesByAttribute = new Map<number, Attribute["values"]>();
  valueRows.forEach((item) => {
    const bucket = attributeValuesByAttribute.get(item.atributId) ?? [];
    bucket.push({
      id: String(item.id),
      value: item.valoare,
      slug: item.slug,
    });
    attributeValuesByAttribute.set(item.atributId, bucket);
  });

  const attributeIdsBySubcategory = new Map<number, string[]>();
  links.forEach((item) => {
    const bucket = attributeIdsBySubcategory.get(item.subcategorieId) ?? [];
    bucket.push(String(item.atributId));
    attributeIdsBySubcategory.set(item.subcategorieId, bucket);
  });

  const attributes: Attribute[] = attributeRows.map((item) => ({
    id: String(item.id),
    name: item.nume,
    slug: item.slug,
    isFilterable: item.esteFiltrabil ?? true,
    isVisible: item.esteVizibil ?? true,
    values: attributeValuesByAttribute.get(item.id) ?? [],
  }));

  const subcategoriesByCategory = new Map<number, Category["subcategories"]>();
  subcategoryRows.forEach((item) => {
    const bucket = subcategoriesByCategory.get(item.categorieId) ?? [];
    bucket.push({
      id: String(item.id),
      name: item.nume,
      slug: item.slug,
      isActive: !item.deletedAt,
      metaTitle: item.metaTitle ?? undefined,
      metaDescription: item.metaDescription ?? undefined,
      attributeIds: attributeIdsBySubcategory.get(item.id) ?? [],
      productCount: productCountBySubcategory.get(item.id) ?? 0,
    });
    subcategoriesByCategory.set(item.categorieId, bucket);
  });

  const categories: Category[] = categoryRows.map((item) => ({
    id: String(item.id),
    name: item.nume,
    slug: item.slug,
    isActive: !item.deletedAt,
    icon: item.icon ?? undefined,
    image: item.imagine ?? undefined,
    metaTitle: item.metaTitle ?? undefined,
    metaDescription: item.metaDescription ?? undefined,
    subcategories: subcategoriesByCategory.get(item.id) ?? [],
  }));

  categories.sort((left, right) => {
    const leftActive = left.isActive !== false ? 1 : 0;
    const rightActive = right.isActive !== false ? 1 : 0;
    if (leftActive !== rightActive) {
      return rightActive - leftActive;
    }
    return left.name.localeCompare(right.name);
  });
  categories.forEach((category) => {
    category.subcategories.sort((left, right) => {
      const leftActive = left.isActive !== false ? 1 : 0;
      const rightActive = right.isActive !== false ? 1 : 0;
      if (leftActive !== rightActive) {
        return rightActive - leftActive;
      }
      return left.name.localeCompare(right.name);
    });
  });

  return { categories, attributes };
};

export const createCategory = async (payload: CategoryPayload) => {
  const [created] = await db
    .insert(categorii)
    .values({
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      icon: normalizeOptional(payload.icon),
      imagine: normalizeOptional(payload.image),
      metaTitle: normalizeOptional(payload.metaTitle),
      metaDescription: normalizeOptional(payload.metaDescription),
    })
    .returning({ id: categorii.id });

  if (!created) {
    throw new Error("Nu s-a putut crea categoria.");
  }

  return created.id;
};

export const updateCategory = async (id: number, payload: CategoryPayload) => {
  await db
    .update(categorii)
    .set({
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      icon: normalizeOptional(payload.icon),
      imagine: normalizeOptional(payload.image),
      metaTitle: normalizeOptional(payload.metaTitle),
      metaDescription: normalizeOptional(payload.metaDescription),
    })
    .where(and(eq(categorii.id, id), isNull(categorii.deletedAt)));
};

export const deleteCategory = async (id: number) => {
  const deletedAt = new Date().toISOString();

  await db
    .update(subcategorii)
    .set({ deletedAt })
    .where(and(eq(subcategorii.categorieId, id), isNull(subcategorii.deletedAt)));

  await db
    .update(categorii)
    .set({ deletedAt })
    .where(and(eq(categorii.id, id), isNull(categorii.deletedAt)));
};

export const createSubcategory = async (payload: SubcategoryPayload) => {
  const [created] = await db
    .insert(subcategorii)
    .values({
      categorieId: payload.categoryId,
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      metaTitle: normalizeOptional(payload.metaTitle),
      metaDescription: normalizeOptional(payload.metaDescription),
    })
    .returning({ id: subcategorii.id });

  if (!created) {
    throw new Error("Nu s-a putut crea subcategoria.");
  }

  return created.id;
};

export const updateSubcategory = async (
  id: number,
  payload: Omit<SubcategoryPayload, "categoryId">,
) => {
  await db
    .update(subcategorii)
    .set({
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      metaTitle: normalizeOptional(payload.metaTitle),
      metaDescription: normalizeOptional(payload.metaDescription),
    })
    .where(and(eq(subcategorii.id, id), isNull(subcategorii.deletedAt)));
};

export const deleteSubcategory = async (id: number) => {
  const deletedAt = new Date().toISOString();

  await db
    .update(subcategorii)
    .set({ deletedAt })
    .where(and(eq(subcategorii.id, id), isNull(subcategorii.deletedAt)));
};

export const restoreCategory = async (id: number) => {
  await db
    .update(categorii)
    .set({ deletedAt: null })
    .where(eq(categorii.id, id));
  await db
    .update(subcategorii)
    .set({ deletedAt: null })
    .where(eq(subcategorii.categorieId, id));
};

export const hardDeleteCategory = async (id: number) => {
  const subcategoryIds = await db
    .select({ id: subcategorii.id })
    .from(subcategorii)
    .where(eq(subcategorii.categorieId, id));

  const ids = subcategoryIds.map((item) => item.id);

  if (ids.length > 0) {
    const usage = await db
      .select({ total: count(produse.id) })
      .from(produse)
      .where(inArray(produse.subcategorieId, ids));
    const linkedProducts = Number(usage[0]?.total ?? 0);

    if (linkedProducts > 0) {
      throw new Error(
        "Categoria are subcategorii folosite de produse si nu poate fi stearsa definitiv.",
      );
    }
  }

  if (ids.length > 0) {
    await db.delete(subcategorii).where(eq(subcategorii.categorieId, id));
  }
  await db.delete(categorii).where(eq(categorii.id, id));
};

export const restoreSubcategory = async (id: number) => {
  await db
    .update(subcategorii)
    .set({ deletedAt: null })
    .where(eq(subcategorii.id, id));
};

export const hardDeleteSubcategory = async (id: number) => {
  const usage = await db
    .select({ total: count(produse.id) })
    .from(produse)
    .where(eq(produse.subcategorieId, id));
  const linkedProducts = Number(usage[0]?.total ?? 0);

  if (linkedProducts > 0) {
    throw new Error(
      "Subcategoria este folosita de produse si nu poate fi stearsa definitiv.",
    );
  }

  await db.delete(subcategorii).where(eq(subcategorii.id, id));
};

export const upsertSubcategoryAttributes = async ({
  subcategoryId,
  attributeIds,
}: {
  subcategoryId: number;
  attributeIds: number[];
}) => {
  await db
    .delete(subcategoriiAtribute)
    .where(eq(subcategoriiAtribute.subcategorieId, subcategoryId));

  if (attributeIds.length === 0) {
    return;
  }

  await db.insert(subcategoriiAtribute).values(
    attributeIds.map((attributeId) => ({
      subcategorieId: subcategoryId,
      atributId: attributeId,
    })),
  );
};

export const createAttribute = async (payload: AttributePayload) => {
  const [created] = await db
    .insert(atribute)
    .values({
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      tipValoare: payload.valueType,
      esteFiltrabil: payload.isFilterable,
      esteVizibil: payload.isVisible,
    })
    .returning({ id: atribute.id });

  if (!created) {
    throw new Error("Nu s-a putut crea atributul.");
  }

  if (payload.values.length > 0) {
    await db.insert(valoriAtribute).values(
      payload.values.map((item) => ({
        atributId: created.id,
        eticheta: item.label.trim(),
        valoare: item.value.trim(),
        unitate: normalizeOptional(item.unit),
        slug: item.slug.trim(),
      })),
    );
  }

  return created.id;
};

export const deleteAttribute = async (attributeId: number) => {
  const [subcategoryUsage, variantUsage] = await Promise.all([
    db
      .select({ total: count(subcategoriiAtribute.id) })
      .from(subcategoriiAtribute)
      .where(eq(subcategoriiAtribute.atributId, attributeId)),
    db
      .select({ total: count(varianteProduseAtribute.id) })
      .from(varianteProduseAtribute)
      .where(eq(varianteProduseAtribute.atributId, attributeId)),
  ]);

  const inSubcategories = Number(subcategoryUsage[0]?.total ?? 0);
  const inVariants = Number(variantUsage[0]?.total ?? 0);

  if (inSubcategories > 0 || inVariants > 0) {
    throw new Error(
      "Atributul este in uz si nu poate fi sters. Elimina mai intai asocierile cu subcategorii/variante.",
    );
  }

  const deletedAt = new Date().toISOString();
  await db
    .update(atribute)
    .set({ deletedAt })
    .where(and(eq(atribute.id, attributeId), isNull(atribute.deletedAt)));

  await db
    .update(valoriAtribute)
    .set({ deletedAt })
    .where(
      and(
        eq(valoriAtribute.atributId, attributeId),
        isNull(valoriAtribute.deletedAt),
      ),
    );
};

export const ensureAttributeIdsExist = async (attributeIds: number[]) => {
  if (attributeIds.length === 0) {
    return [] as number[];
  }

  const rows = await db
    .select({ id: atribute.id })
    .from(atribute)
    .where(inArray(atribute.id, attributeIds));

  return rows.map((item) => item.id);
};
