import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { isLucideCategoryIconValue } from "@/lib/icons/category-icons";
import {
  atribute,
  categorii,
  produse,
  subcategorii,
  subcategoriiAtribute,
  varianteProduseAtribute,
  valoriAtribute,
} from "@/lib/db/schema";
import type { Attribute, Category, NavCategory } from "@/features/catalog/types";
import { buildPaginationMeta, ensurePaginatedWindow } from "@/lib/pagination";
import {
  getApprovedImageUrlValidationMessage,
  isApprovedImageUrl,
} from "@/lib/security/media-sources";
import { parseOrThrow } from "@/lib/utils/normalizers";
import { CATALOG_NAV_CACHE_TAG } from "@/features/storefront/cache";
import {
  ATTRIBUTE_NAME_MAX_LENGTH,
  ATTRIBUTE_SLUG_MAX_LENGTH,
  ATTRIBUTE_UNIT_MAX_LENGTH,
  ATTRIBUTE_VALUE_LABEL_MAX_LENGTH,
  ATTRIBUTE_VALUE_MAX_LENGTH,
} from "@/lib/constants/catalog-field-limits";

export type CategoriesPageData = {
  categories: Category[];
  attributes: Attribute[];
};

export type PaginatedCategoriesPageData = CategoriesPageData & {
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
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

const positiveIdSchema = z.coerce.number().int().positive("ID invalid.");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const requiredCategoryNameSchema = z.string().trim().min(1).max(255);
const requiredCategorySlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(slugPattern);
const optionalImageUrlSchema = z
  .string()
  .trim()
  .url("URL-ul imaginii este invalid.")
  .max(2048, "URL-ul imaginii este prea lung.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) => !value || isApprovedImageUrl(value),
    getApprovedImageUrlValidationMessage(),
  );
const optionalCategoryIconSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) => !value || isLucideCategoryIconValue(value),
    "Icon invalid.",
  );
const optionalMetaTitleSchema = z
  .string()
  .trim()
  .max(255)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));
const optionalMetaDescriptionSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));
const paginationInputSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});
const categoryPayloadSchema = z.object({
  name: requiredCategoryNameSchema,
  slug: requiredCategorySlugSchema,
  icon: optionalCategoryIconSchema,
  image: optionalImageUrlSchema,
  metaTitle: optionalMetaTitleSchema,
  metaDescription: optionalMetaDescriptionSchema,
  showOnHome: z.boolean().optional(),
});
const subcategoryPayloadSchema = z.object({
  categoryId: positiveIdSchema,
  name: requiredCategoryNameSchema,
  slug: requiredCategorySlugSchema,
  metaTitle: optionalMetaTitleSchema,
  metaDescription: optionalMetaDescriptionSchema,
});
const updateSubcategoryPayloadSchema = subcategoryPayloadSchema.omit({
  categoryId: true,
});
const upsertSubcategoryAttributesSchema = z.object({
  subcategoryId: positiveIdSchema,
  attributeIds: z.array(positiveIdSchema),
});
const reorderIdsSchema = z.array(positiveIdSchema).min(1).max(1000);
const createAttributePayloadSchema = z.object({
  name: z.string().trim().min(1).max(ATTRIBUTE_NAME_MAX_LENGTH),
  slug: z.string().trim().min(1).max(ATTRIBUTE_SLUG_MAX_LENGTH).regex(slugPattern),
  valueType: z.enum(["text", "color", "number", "boolean"]),
  isFilterable: z.boolean(),
  isVisible: z.boolean(),
  values: z.array(
    z.object({
      label: z.string().trim().min(1).max(ATTRIBUTE_VALUE_LABEL_MAX_LENGTH),
      value: z.string().trim().min(1).max(ATTRIBUTE_VALUE_MAX_LENGTH),
      unit: z.string().trim().max(ATTRIBUTE_UNIT_MAX_LENGTH).optional(),
      slug: z.string().trim().min(1).max(ATTRIBUTE_SLUG_MAX_LENGTH).regex(slugPattern),
    }),
  ),
});

const normalizeOptional = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

// Construieste doar arborele de categorii/subcategorii (cu attributeIds din
// tabela de legaturi + numar produse). NU incarca cele ~44k valori de atribute,
// deci e ieftin — folosit de nav si homepage.
const buildCategoriesList = async (): Promise<Category[]> => {
  const [categoryRows, subcategoryRows, links, productCounts] = await Promise.all([
    db.select().from(categorii).where(isNull(categorii.deletedAt)),
    db.select().from(subcategorii).where(isNull(subcategorii.deletedAt)),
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
    productCounts
      .filter((item): item is typeof item & { subcategorieId: number } => item.subcategorieId != null)
      .map((item) => [item.subcategorieId, Number(item.total)]),
  );

  const attributeIdsBySubcategory = new Map<number, string[]>();
  links.forEach((item) => {
    const bucket = attributeIdsBySubcategory.get(item.subcategorieId) ?? [];
    bucket.push(String(item.atributId));
    attributeIdsBySubcategory.set(item.subcategorieId, bucket);
  });

  const subcategoriesByCategory = new Map<number, Category["subcategories"]>();
  subcategoryRows.forEach((item) => {
    const bucket = subcategoriesByCategory.get(item.categorieId) ?? [];
    bucket.push({
      id: String(item.id),
      name: item.nume,
      slug: item.slug,
      isActive: true,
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
    isActive: true,
    icon: item.icon ?? undefined,
    image: item.imagine ?? undefined,
    metaTitle: item.metaTitle ?? undefined,
    metaDescription: item.metaDescription ?? undefined,
    showOnHome: item.afisataPeHome,
    subcategories: subcategoriesByCategory.get(item.id) ?? [],
  }));

  const categorySortOrder = new Map<number, number>(
    categoryRows.map((item) => [item.id, item.sortOrder ?? 0]),
  );
  const subcategorySortOrderById = new Map<string, number>();
  subcategoryRows.forEach((item) => {
    subcategorySortOrderById.set(String(item.id), item.sortOrder ?? 0);
  });

  categories.sort((left, right) => {
    const leftOrder = categorySortOrder.get(Number(left.id)) ?? 0;
    const rightOrder = categorySortOrder.get(Number(right.id)) ?? 0;
    if (leftOrder !== rightOrder) return leftOrder - rightOrder;
    return left.name.localeCompare(right.name);
  });
  categories.forEach((category) => {
    category.subcategories.sort((left, right) => {
      const leftOrder = subcategorySortOrderById.get(left.id) ?? 0;
      const rightOrder = subcategorySortOrderById.get(right.id) ?? 0;
      if (leftOrder !== rightOrder) return leftOrder - rightOrder;
      return left.name.localeCompare(right.name);
    });
  });

  return categories;
};

const getCategoriesPageDataUncached = async (): Promise<CategoriesPageData> => {
  const [categories, attributeRows, valueRows] = await Promise.all([
    buildCategoriesList(),
    db.select().from(atribute).where(isNull(atribute.deletedAt)),
    db.select().from(valoriAtribute).where(isNull(valoriAtribute.deletedAt)),
  ]);

  const attributeValuesByAttribute = new Map<number, Attribute["values"]>();
  valueRows.forEach((item) => {
    const bucket = attributeValuesByAttribute.get(item.atributId) ?? [];
    bucket.push({ id: String(item.id), value: item.valoare, slug: item.slug });
    attributeValuesByAttribute.set(item.atributId, bucket);
  });

  const attributes: Attribute[] = attributeRows.map((item) => ({
    id: String(item.id),
    name: item.nume,
    slug: item.slug,
    isFilterable: item.esteFiltrabil ?? true,
    isVisible: item.esteVizibil ?? true,
    values: attributeValuesByAttribute.get(item.id) ?? [],
  }));

  return { categories, attributes };
};

// Versiunea usoara pentru nav + homepage (fara cele 44k valori de atribute).
// Shared across public requests so crawler traffic does not hit Neon for the
// navbar category tree on every page render.
export const getCategoriesNavData = unstable_cache(
  async (): Promise<{ categories: NavCategory[] }> => ({
    categories: (await buildCategoriesList()).map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      isActive: category.isActive,
      icon: category.icon,
      image: category.image,
      productCount: category.subcategories.reduce(
        (total, subcategory) => total + subcategory.productCount,
        0,
      ),
      subcategories: category.subcategories.map((subcategory) => ({
        id: subcategory.id,
        name: subcategory.name,
        slug: subcategory.slug,
      })),
    })),
  }),
  ["catalog-categories-nav-v2"],
  { tags: [CATALOG_NAV_CACHE_TAG] },
);

// Per-request memoization (React cache). NU folosim unstable_cache: payload-ul
// (toate atributele + ~44k valori dupa importul B2B) depaseste limita de 2MB a
// data-cache-ului Next si arunca unhandledRejection la fiecare request, ceea ce
// strica homepage-ul. Caching cross-request vine din revalidate-ul la nivel de
// ruta; bustarea se face natural pe request nou + revalidatePath in admin.
export const getCategoriesPageData = cache(getCategoriesPageDataUncached);

export const getCategoriesPageDataPaginated = async ({
  page = 1,
  pageSize = 10,
}: {
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedCategoriesPageData> => {
  const input = parseOrThrow(paginationInputSchema, { page, pageSize });
  const [countRow] = await db
    .select({ total: sql<number>`count(*)` })
    .from(categorii);
  const totalItems = Number(countRow?.total ?? 0);
  const pagination = buildPaginationMeta({
    page: input.page,
    pageSize: input.pageSize,
    totalItems,
  });

  const [categoryRows, attributeRows, valueRows] = await Promise.all([
    db
      .select()
      .from(categorii)
      .orderBy(
        asc(categorii.deletedAt),
        asc(categorii.sortOrder),
        asc(categorii.nume),
      )
      .limit(pagination.pageSize)
      .offset(pagination.offset),
    db.select().from(atribute).where(isNull(atribute.deletedAt)),
    db.select().from(valoriAtribute).where(isNull(valoriAtribute.deletedAt)),
  ]);

  if (categoryRows.length === 0) {
    return {
      categories: [],
      attributes: attributeRows.map((item) => ({
        id: String(item.id),
        name: item.nume,
        slug: item.slug,
        isFilterable: item.esteFiltrabil ?? true,
        isVisible: item.esteVizibil ?? true,
        values: valueRows
          .filter((value) => value.atributId === item.id)
          .map((value) => ({
            id: String(value.id),
            value: value.valoare,
            slug: value.slug,
          })),
      })),
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalItems: pagination.totalItems,
        totalPages: pagination.totalPages,
      },
    };
  }

  const categoryIds = categoryRows.map((item) => item.id);
  const subcategoryRows = await db
    .select()
    .from(subcategorii)
    .where(inArray(subcategorii.categorieId, categoryIds))
    .orderBy(asc(subcategorii.sortOrder), asc(subcategorii.nume));

  const subcategoryIds = subcategoryRows.map((item) => item.id);
  const [links, productCounts] = subcategoryIds.length
    ? await Promise.all([
        db
          .select()
          .from(subcategoriiAtribute)
          .where(inArray(subcategoriiAtribute.subcategorieId, subcategoryIds)),
        db
          .select({
            subcategorieId: produse.subcategorieId,
            total: count(produse.id),
          })
          .from(produse)
          .where(
            and(
              isNull(produse.deletedAt),
              inArray(produse.subcategorieId, subcategoryIds),
            ),
          )
          .groupBy(produse.subcategorieId),
      ])
    : [[], []];

  const productCountBySubcategory = new Map<number, number>(
    productCounts
      .filter((item): item is typeof item & { subcategorieId: number } => item.subcategorieId != null)
      .map((item) => [item.subcategorieId, Number(item.total)]),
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

  const categories: Category[] = ensurePaginatedWindow(
    categoryRows.map((item) => ({
      id: String(item.id),
      name: item.nume,
      slug: item.slug,
      isActive: !item.deletedAt,
      icon: item.icon ?? undefined,
      image: item.imagine ?? undefined,
      metaTitle: item.metaTitle ?? undefined,
      metaDescription: item.metaDescription ?? undefined,
      showOnHome: item.afisataPeHome,
      subcategories: subcategoriesByCategory.get(item.id) ?? [],
    })),
    pagination,
  );

  return {
    categories,
    attributes,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalItems: pagination.totalItems,
      totalPages: pagination.totalPages,
    },
  };
};

export const createCategory = async (payload: CategoryPayload) => {
  const input = parseOrThrow(categoryPayloadSchema, payload);
  const [created] = await db
    .insert(categorii)
    .values({
      nume: input.name.trim(),
      slug: input.slug.trim(),
      icon: normalizeOptional(input.icon),
      imagine: normalizeOptional(input.image),
      metaTitle: normalizeOptional(input.metaTitle),
      metaDescription: normalizeOptional(input.metaDescription),
      afisataPeHome: input.showOnHome ?? false,
    })
    .returning({ id: categorii.id });

  if (!created) {
    throw new Error("Nu s-a putut crea categoria.");
  }

  return created.id;
};

export const updateCategory = async (id: number, payload: CategoryPayload) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  const input = parseOrThrow(categoryPayloadSchema, payload);
  const [updated] = await db
    .update(categorii)
    .set({
      nume: input.name.trim(),
      slug: input.slug.trim(),
      icon: normalizeOptional(input.icon),
      imagine: normalizeOptional(input.image),
      metaTitle: normalizeOptional(input.metaTitle),
      metaDescription: normalizeOptional(input.metaDescription),
      afisataPeHome: input.showOnHome ?? false,
    })
    .where(and(eq(categorii.id, parsedId), isNull(categorii.deletedAt)))
    .returning({ id: categorii.id });

  if (!updated) {
    throw new Error("Categoria nu poate fi actualizata.");
  }
};

export const deleteCategory = async (id: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  const deletedAt = new Date().toISOString();

  await db.transaction(async (tx) => {
    await tx
      .update(subcategorii)
      .set({ deletedAt })
      .where(and(eq(subcategorii.categorieId, parsedId), isNull(subcategorii.deletedAt)));

    await tx
      .update(categorii)
      .set({ deletedAt })
      .where(and(eq(categorii.id, parsedId), isNull(categorii.deletedAt)));
  });
};

export const createSubcategory = async (payload: SubcategoryPayload) => {
  const input = parseOrThrow(subcategoryPayloadSchema, payload);
  const [parentCategory] = await db
    .select({ id: categorii.id })
    .from(categorii)
    .where(
      and(eq(categorii.id, input.categoryId), isNull(categorii.deletedAt)),
    )
    .limit(1);

  if (!parentCategory) {
    throw new Error("Categoria parinte nu exista sau este inactiva.");
  }

  const [created] = await db
    .insert(subcategorii)
    .values({
      categorieId: input.categoryId,
      nume: input.name.trim(),
      slug: input.slug.trim(),
      metaTitle: normalizeOptional(input.metaTitle),
      metaDescription: normalizeOptional(input.metaDescription),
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
  const parsedId = parseOrThrow(positiveIdSchema, id);
  const input = parseOrThrow(updateSubcategoryPayloadSchema, payload);
  const [updated] = await db
    .update(subcategorii)
    .set({
      nume: input.name.trim(),
      slug: input.slug.trim(),
      metaTitle: normalizeOptional(input.metaTitle),
      metaDescription: normalizeOptional(input.metaDescription),
    })
    .where(and(eq(subcategorii.id, parsedId), isNull(subcategorii.deletedAt)))
    .returning({ id: subcategorii.id });

  if (!updated) {
    throw new Error("Subcategoria nu poate fi actualizata.");
  }
};

export const deleteSubcategory = async (id: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  const deletedAt = new Date().toISOString();

  const [deleted] = await db
    .update(subcategorii)
    .set({ deletedAt })
    .where(and(eq(subcategorii.id, parsedId), isNull(subcategorii.deletedAt)))
    .returning({ id: subcategorii.id });

  if (!deleted) {
    throw new Error("Subcategoria nu a fost gasita sau este deja stearsa.");
  }
};

export const restoreCategory = async (id: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  await db.transaction(async (tx) => {
    const [categoryRow] = await tx
      .select({ deletedAt: categorii.deletedAt })
      .from(categorii)
      .where(eq(categorii.id, parsedId))
      .limit(1);

    if (!categoryRow) {
      throw new Error("Categoria nu a fost gasita.");
    }

    await tx
      .update(categorii)
      .set({ deletedAt: null })
      .where(eq(categorii.id, parsedId));

    // Restore only subcategories soft-deleted in the same category-delete wave.
    if (categoryRow.deletedAt) {
      await tx
        .update(subcategorii)
        .set({ deletedAt: null })
        .where(
          and(
            eq(subcategorii.categorieId, parsedId),
            eq(subcategorii.deletedAt, categoryRow.deletedAt),
          ),
        );
    }
  });
};

export const hardDeleteCategory = async (id: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  await db.transaction(async (tx) => {
    const subcategoryIds = await tx
      .select({ id: subcategorii.id })
      .from(subcategorii)
      .where(eq(subcategorii.categorieId, parsedId));

    const ids = subcategoryIds.map((item) => item.id);

    const usage = await tx
      .select({ total: count(produse.id) })
      .from(produse)
      .where(
        ids.length > 0
          ? sql`${produse.categorieId} = ${parsedId} OR ${produse.subcategorieId} IN (${sql.join(
              ids,
              sql`, `,
            )})`
          : eq(produse.categorieId, parsedId),
      );
    const linkedProducts = Number(usage[0]?.total ?? 0);

    if (linkedProducts > 0) {
      throw new Error(
        "Categoria este folosita de produse si nu poate fi stearsa definitiv.",
      );
    }

    if (ids.length > 0) {
      await tx.delete(subcategorii).where(eq(subcategorii.categorieId, parsedId));
    }
    await tx.delete(categorii).where(eq(categorii.id, parsedId));
  });
};

export const restoreSubcategory = async (id: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  const [subcategory] = await db
    .select({ id: subcategorii.id, categoryId: subcategorii.categorieId })
    .from(subcategorii)
    .where(eq(subcategorii.id, parsedId))
    .limit(1);

  if (!subcategory) {
    throw new Error("Subcategoria nu a fost gasita.");
  }

  const [parentCategory] = await db
    .select({ deletedAt: categorii.deletedAt })
    .from(categorii)
    .where(eq(categorii.id, subcategory.categoryId))
    .limit(1);

  if (!parentCategory || parentCategory.deletedAt) {
    throw new Error("Nu poti reactiva subcategoria cat timp categoria este inactiva.");
  }

  await db
    .update(subcategorii)
    .set({ deletedAt: null })
    .where(eq(subcategorii.id, parsedId));
};

export const hardDeleteSubcategory = async (id: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, id);
  const usage = await db
    .select({ total: count(produse.id) })
    .from(produse)
    .where(eq(produse.subcategorieId, parsedId));
  const linkedProducts = Number(usage[0]?.total ?? 0);

  if (linkedProducts > 0) {
    throw new Error(
      "Subcategoria este folosita de produse si nu poate fi stearsa definitiv.",
    );
  }

  await db.delete(subcategorii).where(eq(subcategorii.id, parsedId));
};

export const upsertSubcategoryAttributes = async ({
  subcategoryId,
  attributeIds,
}: {
  subcategoryId: number;
  attributeIds: number[];
}) => {
  const input = parseOrThrow(upsertSubcategoryAttributesSchema, {
    subcategoryId,
    attributeIds,
  });
  const dedupedAttributeIds = Array.from(new Set(input.attributeIds));

  await db.transaction(async (tx) => {
    await tx
      .delete(subcategoriiAtribute)
      .where(eq(subcategoriiAtribute.subcategorieId, input.subcategoryId));

    if (dedupedAttributeIds.length === 0) {
      return;
    }

    await tx.insert(subcategoriiAtribute).values(
      dedupedAttributeIds.map((attributeId) => ({
        subcategorieId: input.subcategoryId,
        atributId: attributeId,
      })),
    );
  });
};

export const reorderCategories = async (orderedIds: number[]) => {
  const ids = parseOrThrow(reorderIdsSchema, orderedIds);
  const unique = Array.from(new Set(ids));
  if (unique.length !== ids.length) {
    throw new Error("Lista de categorii contine ID-uri duplicate.");
  }

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: categorii.id })
      .from(categorii)
      .where(inArray(categorii.id, unique));

    if (existing.length !== unique.length) {
      throw new Error("Una sau mai multe categorii nu au fost gasite.");
    }

    await Promise.all(
      unique.map((categoryId, index) =>
        tx
          .update(categorii)
          .set({ sortOrder: index })
          .where(eq(categorii.id, categoryId)),
      ),
    );
  });
};

export const moveCategoryOrder = async (
  categoryId: number,
  direction: "up" | "down",
) => {
  const parsedId = parseOrThrow(positiveIdSchema, categoryId);

  await db.transaction(async (tx) => {
    const all = await tx
      .select({ id: categorii.id })
      .from(categorii)
      .orderBy(
        asc(categorii.deletedAt),
        asc(categorii.sortOrder),
        asc(categorii.nume),
      );

    const idx = all.findIndex((row) => row.id === parsedId);
    if (idx < 0) {
      throw new Error("Categoria nu a fost gasita.");
    }
    const neighborIdx = direction === "up" ? idx - 1 : idx + 1;
    if (neighborIdx < 0 || neighborIdx >= all.length) {
      return;
    }

    [all[idx], all[neighborIdx]] = [all[neighborIdx], all[idx]];

    await Promise.all(
      all.map((row, position) =>
        tx
          .update(categorii)
          .set({ sortOrder: position })
          .where(eq(categorii.id, row.id)),
      ),
    );
  });
};

export const reorderSubcategories = async (
  categoryId: number,
  orderedIds: number[],
) => {
  const parsedCategoryId = parseOrThrow(positiveIdSchema, categoryId);
  const ids = parseOrThrow(reorderIdsSchema, orderedIds);
  const unique = Array.from(new Set(ids));
  if (unique.length !== ids.length) {
    throw new Error("Lista de subcategorii contine ID-uri duplicate.");
  }

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: subcategorii.id })
      .from(subcategorii)
      .where(
        and(
          inArray(subcategorii.id, unique),
          eq(subcategorii.categorieId, parsedCategoryId),
        ),
      );

    if (existing.length !== unique.length) {
      throw new Error(
        "Una sau mai multe subcategorii nu apartin categoriei sau nu exista.",
      );
    }

    await Promise.all(
      unique.map((subcategoryId, index) =>
        tx
          .update(subcategorii)
          .set({ sortOrder: index })
          .where(eq(subcategorii.id, subcategoryId)),
      ),
    );
  });
};

export const createAttribute = async (payload: AttributePayload) => {
  const input = parseOrThrow(createAttributePayloadSchema, payload);
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(atribute)
      .values({
        nume: input.name.trim(),
        slug: input.slug.trim(),
        tipValoare: input.valueType,
        esteFiltrabil: input.isFilterable,
        esteVizibil: input.isVisible,
      })
      .returning({ id: atribute.id });

    if (!created) {
      throw new Error("Nu s-a putut crea atributul.");
    }

    if (input.values.length > 0) {
      await tx.insert(valoriAtribute).values(
        input.values.map((item) => ({
          atributId: created.id,
          eticheta: item.label.trim(),
          valoare: item.value.trim(),
          unitate: normalizeOptional(item.unit),
          slug: item.slug.trim(),
        })),
      );
    }

    return created.id;
  });
};

export const deleteAttribute = async (attributeId: number) => {
  const parsedId = parseOrThrow(positiveIdSchema, attributeId);
  const [subcategoryUsage, variantUsage] = await Promise.all([
    db
      .select({ total: count(subcategoriiAtribute.id) })
      .from(subcategoriiAtribute)
      .where(eq(subcategoriiAtribute.atributId, parsedId)),
    db
      .select({ total: count(varianteProduseAtribute.id) })
      .from(varianteProduseAtribute)
      .where(eq(varianteProduseAtribute.atributId, parsedId)),
  ]);

  const inSubcategories = Number(subcategoryUsage[0]?.total ?? 0);
  const inVariants = Number(variantUsage[0]?.total ?? 0);

  if (inSubcategories > 0 || inVariants > 0) {
    throw new Error(
      "Atributul este in uz si nu poate fi sters. Elimina mai intai asocierile cu subcategorii/variante.",
    );
  }

  const deletedAt = new Date().toISOString();
  await db.transaction(async (tx) => {
    await tx
      .update(atribute)
      .set({ deletedAt })
      .where(and(eq(atribute.id, parsedId), isNull(atribute.deletedAt)));

    await tx
      .update(valoriAtribute)
      .set({ deletedAt })
      .where(
        and(
          eq(valoriAtribute.atributId, parsedId),
          isNull(valoriAtribute.deletedAt),
        ),
      );
  });
};

export const ensureAttributeIdsExist = async (attributeIds: number[]) => {
  const input = parseOrThrow(z.array(positiveIdSchema), attributeIds);
  if (input.length === 0) {
    return [] as number[];
  }

  const uniqueIds = Array.from(new Set(input));
  const rows = await db
    .select({ id: atribute.id })
    .from(atribute)
    .where(and(inArray(atribute.id, uniqueIds), isNull(atribute.deletedAt)));

  return rows.map((item) => item.id);
};
