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

  revalidateCategories();
  return getCategoriesPageData();
};

export const deleteCategoryAction = async (categoryId: string) => {
  const parsedCategoryId = parseOrThrow(idActionSchema, categoryId);
  await deleteCategory(parsedCategoryId);
  revalidateCategories();
  return getCategoriesPageData();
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

  revalidateCategories();
  return getCategoriesPageData();
};

export const deleteSubcategoryAction = async (subcategoryId: string) => {
  const parsedSubcategoryId = parseOrThrow(idActionSchema, subcategoryId);
  await deleteSubcategory(parsedSubcategoryId);
  revalidateCategories();
  return getCategoriesPageData();
};

export const restoreCategoryAction = async (categoryId: string) => {
  const parsedCategoryId = parseOrThrow(idActionSchema, categoryId);
  await restoreCategory(parsedCategoryId);
  revalidateCategories();
  return getCategoriesPageData();
};

export const hardDeleteCategoryAction = async (categoryId: string) => {
  const parsedCategoryId = parseOrThrow(idActionSchema, categoryId);
  await hardDeleteCategory(parsedCategoryId);
  revalidateCategories();
  return getCategoriesPageData();
};

export const restoreSubcategoryAction = async (subcategoryId: string) => {
  const parsedSubcategoryId = parseOrThrow(idActionSchema, subcategoryId);
  await restoreSubcategory(parsedSubcategoryId);
  revalidateCategories();
  return getCategoriesPageData();
};

export const hardDeleteSubcategoryAction = async (subcategoryId: string) => {
  const parsedSubcategoryId = parseOrThrow(idActionSchema, subcategoryId);
  await hardDeleteSubcategory(parsedSubcategoryId);
  revalidateCategories();
  return getCategoriesPageData();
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

  revalidateCategories();
  return getCategoriesPageData();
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

  revalidateCategories();
  const snapshot = await getCategoriesPageData();

  return {
    ...snapshot,
    createdAttributeId: String(createdAttributeId),
  };
};

export const deleteAttributeAction = async (attributeId: string) => {
  const parsedAttributeId = parseOrThrow(idActionSchema, attributeId);
  await deleteAttribute(parsedAttributeId);
  revalidateCategories();
  return getCategoriesPageData();
};
