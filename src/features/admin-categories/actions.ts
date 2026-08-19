"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  createAttribute,
  createCategory,
  createSubcategory,
  deleteAttribute,
  deleteCategory,
  deleteSubcategory,
  ensureAttributeIdsExist,
  getCategoriesPageData,
  hardDeleteCategory,
  hardDeleteSubcategory,
  moveCategoryOrder,
  reorderCategories,
  reorderSubcategories,
  restoreCategory,
  restoreSubcategory,
  updateCategory,
  updateSubcategory,
  upsertSubcategoryAttributes,
} from "@/features/catalog/server";
import {
  categoryAttributeCreateSchema,
  categorySaveSchema,
  idActionSchema,
  moveCategoryOrderSchema,
  parseOrThrow,
  reorderCategoriesSchema,
  reorderSubcategoriesSchema,
  subcategoryAttributesSaveSchema,
  subcategorySaveSchema,
} from "@/lib/validations/admin-actions";
import { validateAdminInput } from "@/lib/admin/validation";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { CATALOG_NAV_CACHE_TAG } from "@/features/storefront/cache";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";

const categoriesPath = "/dashboard/categorii";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-categories",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 512 * 1024,
  perClientMax: 30,
  globalMax: 140,
});
const logAction = mutationGuard.log;

const revalidateCategories = () => {
  revalidatePath(categoriesPath);
  revalidateTag("catalog-categories", "max");
  revalidateTag(CATALOG_NAV_CACHE_TAG, "max");
  // Bifa „Afiseaza pe home" schimba randurile de categorii de pe home.
  revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
  void purgeCloudflareStorefrontCache();
};

const getCategoriesSnapshot = async () => {
  revalidateCategories();
  return getCategoriesPageData();
};

const runCategoryIdMutation = async (
  mutationKey: string,
  rawId: string,
  mutation: (id: number) => Promise<void>,
) => {
  const parsedId = parseOrThrow(idActionSchema, rawId);
  await mutationGuard.enforce({
    action: mutationKey,
    payload: { id: parsedId },
    rateLimitKey: String(parsedId),
  });
  try {
    await mutation(parsedId);
    logAction(mutationKey, "success", { id: parsedId });
    return getCategoriesSnapshot();
  } catch (error) {
    logAction(mutationKey, "error", {
      id: parsedId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const saveCategoryAction = async (payload: {
  id?: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
  showOnHome?: boolean;
}) => {
  const input = validateAdminInput(categorySaveSchema, payload, {
    summary: "Verifica datele categoriei:",
    fieldMap: {
      id: "Categorie",
      name: "Categorie > Nume",
      slug: "Categorie > Slug",
      icon: "Categorie > Icon",
      image: "Categorie > Imagine",
      metaTitle: "Categorie > Meta title",
      metaDescription: "Categorie > Meta description",
      showOnHome: "Categorie > Afiseaza pe home",
    },
  });
  const action = input.id ? "updateCategory" : "createCategory";
  return mutationGuard.runIdempotent(
    {
      action: "saveCategoryAction",
      payload: input,
      rateLimitKey: String(input.id ?? "new"),
    },
    async () => {
      try {
        if (input.id) {
          await updateCategory(input.id, input);
        } else {
          await createCategory(input);
        }
        logAction(action, "success", { id: input.id ?? null, slug: input.slug });
        return getCategoriesSnapshot();
      } catch (error) {
        logAction(action, "error", {
          id: input.id ?? null,
          slug: input.slug,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const deleteCategoryAction = async (categoryId: string) => {
  return runCategoryIdMutation("deleteCategory", categoryId, deleteCategory);
};

export const saveSubcategoryAction = async (payload: {
  id?: string;
  categoryId: string;
  name: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
}) => {
  const input = validateAdminInput(subcategorySaveSchema, payload, {
    summary: "Verifica datele subcategoriei:",
    fieldMap: {
      id: "Subcategorie",
      categoryId: "Subcategorie > Categorie",
      name: "Subcategorie > Nume",
      slug: "Subcategorie > Slug",
      metaTitle: "Subcategorie > Meta title",
      metaDescription: "Subcategorie > Meta description",
    },
  });
  const action = input.id ? "updateSubcategory" : "createSubcategory";
  return mutationGuard.runIdempotent(
    {
      action: "saveSubcategoryAction",
      payload: input,
      rateLimitKey: String(input.id ?? input.categoryId),
    },
    async () => {
      try {
        if (input.id) {
          await updateSubcategory(input.id, {
            name: input.name,
            slug: input.slug,
            metaTitle: input.metaTitle,
            metaDescription: input.metaDescription,
          });
        } else {
          await createSubcategory({
            categoryId: input.categoryId,
            name: input.name,
            slug: input.slug,
            metaTitle: input.metaTitle,
            metaDescription: input.metaDescription,
          });
        }
        logAction(action, "success", {
          id: input.id ?? null,
          categoryId: input.categoryId,
          slug: input.slug,
        });
        return getCategoriesSnapshot();
      } catch (error) {
        logAction(action, "error", {
          id: input.id ?? null,
          categoryId: input.categoryId,
          slug: input.slug,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const deleteSubcategoryAction = async (subcategoryId: string) => {
  return runCategoryIdMutation(
    "deleteSubcategory",
    subcategoryId,
    deleteSubcategory,
  );
};

export const restoreCategoryAction = async (categoryId: string) => {
  return runCategoryIdMutation("restoreCategory", categoryId, restoreCategory);
};

export const hardDeleteCategoryAction = async (categoryId: string) => {
  return runCategoryIdMutation(
    "hardDeleteCategory",
    categoryId,
    hardDeleteCategory,
  );
};

export const restoreSubcategoryAction = async (subcategoryId: string) => {
  return runCategoryIdMutation(
    "restoreSubcategory",
    subcategoryId,
    restoreSubcategory,
  );
};

export const hardDeleteSubcategoryAction = async (subcategoryId: string) => {
  return runCategoryIdMutation(
    "hardDeleteSubcategory",
    subcategoryId,
    hardDeleteSubcategory,
  );
};

export const saveSubcategoryAttributesAction = async (payload: {
  subcategoryId: string;
  attributeIds: string[];
}) => {
  const input = validateAdminInput(subcategoryAttributesSaveSchema, payload, {
    summary: "Verifica atributele subcategoriei:",
    fieldMap: {
      subcategoryId: "Subcategorie",
      attributeIds: "Subcategorie > Atribute",
    },
  });
  const existingIds = await ensureAttributeIdsExist(input.attributeIds);
  const uniqueRequestedCount = new Set(input.attributeIds).size;

  if (existingIds.length !== uniqueRequestedCount) {
    throw new Error("Unele atribute selectate nu mai sunt disponibile.");
  }

  return mutationGuard.runIdempotent(
    {
      action: "saveSubcategoryAttributesAction",
      payload: input,
      rateLimitKey: String(input.subcategoryId),
    },
    async () => {
      try {
        await upsertSubcategoryAttributes({
          subcategoryId: input.subcategoryId,
          attributeIds: existingIds,
        });
        logAction("saveSubcategoryAttributes", "success", {
          subcategoryId: input.subcategoryId,
          count: existingIds.length,
        });
        return getCategoriesSnapshot();
      } catch (error) {
        logAction("saveSubcategoryAttributes", "error", {
          subcategoryId: input.subcategoryId,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const createAttributeAction = async (payload: {
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  values: { label: string; value: string; unit?: string; slug: string }[];
}) => {
  const input = validateAdminInput(categoryAttributeCreateSchema, payload, {
    summary: "Verifica atributul nou:",
    formatPath(path) {
      if (path[0] === "values" && typeof path[1] === "number") {
        const field = typeof path[2] === "string" ? String(path[2]) : "Camp";
        const labelMap: Record<string, string> = {
          label: "Eticheta",
          value: "Valoare",
          unit: "Unitate",
          slug: "Slug",
        };
        return `Valoare ${Number(path[1]) + 1} > ${labelMap[field] ?? field}`;
      }

      const topLevelMap: Record<string, string> = {
        name: "Atribut > Nume",
        slug: "Atribut > Slug",
        valueType: "Atribut > Tip valoare",
        isFilterable: "Atribut > Filtrabil",
        isVisible: "Atribut > Vizibil",
        values: "Atribut > Valori",
      };

      return typeof path[0] === "string"
        ? (topLevelMap[String(path[0])] ?? String(path[0]))
        : "Atribut";
    },
  });
  return mutationGuard.runIdempotent(
    {
      action: "createAttributeAction",
      payload: input,
      rateLimitKey: input.slug,
    },
    async () => {
      try {
        const createdAttributeId = await createAttribute(input);
        const snapshot = await getCategoriesSnapshot();
        logAction("createAttribute", "success", {
          createdAttributeId,
          slug: input.slug,
        });
        return {
          ...snapshot,
          createdAttributeId: String(createdAttributeId),
        };
      } catch (error) {
        logAction("createAttribute", "error", {
          slug: input.slug,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const deleteAttributeAction = async (attributeId: string) => {
  return runCategoryIdMutation("deleteAttribute", attributeId, deleteAttribute);
};

export const moveCategoryOrderAction = async (payload: {
  categoryId: string;
  direction: "up" | "down";
}) => {
  const input = validateAdminInput(moveCategoryOrderSchema, payload, {
    summary: "Verifica mutarea categoriei:",
    fieldMap: {
      categoryId: "Categorie",
      direction: "Directie",
    },
  });
  return mutationGuard.runIdempotent(
    {
      action: "moveCategoryOrderAction",
      payload: input,
      rateLimitKey: String(input.categoryId),
    },
    async () => {
      try {
        await moveCategoryOrder(input.categoryId, input.direction);
        logAction("moveCategoryOrder", "success", {
          categoryId: input.categoryId,
          direction: input.direction,
        });
        return getCategoriesSnapshot();
      } catch (error) {
        logAction("moveCategoryOrder", "error", {
          categoryId: input.categoryId,
          direction: input.direction,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const reorderCategoriesAction = async (payload: {
  orderedIds: string[];
}) => {
  const input = validateAdminInput(reorderCategoriesSchema, payload, {
    summary: "Verifica ordinea categoriilor:",
    fieldMap: {
      orderedIds: "Ordine categorii",
    },
  });
  return mutationGuard.runIdempotent(
    {
      action: "reorderCategoriesAction",
      payload: input,
      rateLimitKey: "categories",
    },
    async () => {
      try {
        await reorderCategories(input.orderedIds);
        logAction("reorderCategories", "success", {
          count: input.orderedIds.length,
        });
        return getCategoriesSnapshot();
      } catch (error) {
        logAction("reorderCategories", "error", {
          count: input.orderedIds.length,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const reorderSubcategoriesAction = async (payload: {
  categoryId: string;
  orderedIds: string[];
}) => {
  const input = validateAdminInput(reorderSubcategoriesSchema, payload, {
    summary: "Verifica ordinea subcategoriilor:",
    fieldMap: {
      categoryId: "Categorie",
      orderedIds: "Ordine subcategorii",
    },
  });
  return mutationGuard.runIdempotent(
    {
      action: "reorderSubcategoriesAction",
      payload: input,
      rateLimitKey: String(input.categoryId),
    },
    async () => {
      try {
        await reorderSubcategories(input.categoryId, input.orderedIds);
        logAction("reorderSubcategories", "success", {
          categoryId: input.categoryId,
          count: input.orderedIds.length,
        });
        return getCategoriesSnapshot();
      } catch (error) {
        logAction("reorderSubcategories", "error", {
          categoryId: input.categoryId,
          count: input.orderedIds.length,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};
