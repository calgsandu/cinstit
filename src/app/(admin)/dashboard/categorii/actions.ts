"use server";

import { revalidatePath } from "next/cache";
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
  restoreCategory,
  restoreSubcategory,
  updateCategory,
  updateSubcategory,
  upsertSubcategoryAttributes,
} from "@/lib/services/categories";
import {
  categoryAttributeCreateSchema,
  categorySaveSchema,
  idActionSchema,
  parseOrThrow,
  subcategoryAttributesSaveSchema,
  subcategorySaveSchema,
} from "@/lib/validations/admin-actions";

const categoriesPath = "/dashboard/categorii";

const revalidateCategories = () => {
  revalidatePath(categoriesPath);
};

const getCategoriesSnapshot = async () => {
  revalidateCategories();
  return getCategoriesPageData();
};

const runCategoryIdMutation = async (
  rawId: string,
  mutation: (id: number) => Promise<void>,
) => {
  const parsedId = parseOrThrow(idActionSchema, rawId);
  await mutation(parsedId);
  return getCategoriesSnapshot();
};

export const saveCategoryAction = async (payload: {
  id?: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
}) => {
  const input = parseOrThrow(categorySaveSchema, payload);

  if (input.id) {
    await updateCategory(input.id, input);
  } else {
    await createCategory(input);
  }

  return getCategoriesSnapshot();
};

export const deleteCategoryAction = async (categoryId: string) => {
  return runCategoryIdMutation(categoryId, deleteCategory);
};

export const saveSubcategoryAction = async (payload: {
  id?: string;
  categoryId: string;
  name: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
}) => {
  const input = parseOrThrow(subcategorySaveSchema, payload);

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

  return getCategoriesSnapshot();
};

export const deleteSubcategoryAction = async (subcategoryId: string) => {
  return runCategoryIdMutation(subcategoryId, deleteSubcategory);
};

export const restoreCategoryAction = async (categoryId: string) => {
  return runCategoryIdMutation(categoryId, restoreCategory);
};

export const hardDeleteCategoryAction = async (categoryId: string) => {
  return runCategoryIdMutation(categoryId, hardDeleteCategory);
};

export const restoreSubcategoryAction = async (subcategoryId: string) => {
  return runCategoryIdMutation(subcategoryId, restoreSubcategory);
};

export const hardDeleteSubcategoryAction = async (subcategoryId: string) => {
  return runCategoryIdMutation(subcategoryId, hardDeleteSubcategory);
};

export const saveSubcategoryAttributesAction = async (payload: {
  subcategoryId: string;
  attributeIds: string[];
}) => {
  const input = parseOrThrow(subcategoryAttributesSaveSchema, payload);
  const existingIds = await ensureAttributeIdsExist(input.attributeIds);
  const uniqueRequestedCount = new Set(input.attributeIds).size;

  if (existingIds.length !== uniqueRequestedCount) {
    throw new Error("Unele atribute selectate nu mai sunt disponibile.");
  }

  await upsertSubcategoryAttributes({
    subcategoryId: input.subcategoryId,
    attributeIds: existingIds,
  });

  return getCategoriesSnapshot();
};

export const createAttributeAction = async (payload: {
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  values: { label: string; value: string; unit?: string; slug: string }[];
}) => {
  const input = parseOrThrow(categoryAttributeCreateSchema, payload);
  const createdAttributeId = await createAttribute(input);

  const snapshot = await getCategoriesSnapshot();

  return {
    ...snapshot,
    createdAttributeId: String(createdAttributeId),
  };
};

export const deleteAttributeAction = async (attributeId: string) => {
  return runCategoryIdMutation(attributeId, deleteAttribute);
};
