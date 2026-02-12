"use server";

import { revalidatePath } from "next/cache";
import {
  createAttribute,
  createAttributeValue,
  deleteAttribute,
  deleteAttributeValue,
  getAttributesAdminData,
  hardDeleteAttribute,
  hardDeleteAttributeValue,
  restoreAttribute,
  restoreAttributeValue,
  updateAttribute,
  updateAttributeValue,
} from "@/lib/services/attributes";
import {
  attributeSaveSchema,
  attributeValueSaveSchema,
  idActionSchema,
  parseOrThrow,
} from "@/lib/validations/admin-actions";

const attributesPath = "/dashboard/atribute";
const categoriesPath = "/dashboard/categorii";

const revalidateAdminPages = () => {
  revalidatePath(attributesPath);
  revalidatePath(categoriesPath);
};

export const saveAttributeAction = async (payload: {
  id?: string;
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
}) => {
  const input = parseOrThrow(attributeSaveSchema, payload);

  if (input.id) {
    await updateAttribute(input.id, input);
  } else {
    await createAttribute(input);
  }

  revalidateAdminPages();
  return getAttributesAdminData();
};

export const removeAttributeAction = async (attributeId: string) => {
  const parsedAttributeId = parseOrThrow(idActionSchema, attributeId);
  await deleteAttribute(parsedAttributeId);
  revalidateAdminPages();
  return getAttributesAdminData();
};

export const restoreAttributeAction = async (attributeId: string) => {
  const parsedAttributeId = parseOrThrow(idActionSchema, attributeId);
  await restoreAttribute(parsedAttributeId);
  revalidateAdminPages();
  return getAttributesAdminData();
};

export const hardDeleteAttributeAction = async (attributeId: string) => {
  const parsedAttributeId = parseOrThrow(idActionSchema, attributeId);
  await hardDeleteAttribute(parsedAttributeId);
  revalidateAdminPages();
  return getAttributesAdminData();
};

export const saveAttributeValueAction = async (payload: {
  id?: string;
  attributeId: string;
  label: string;
  value: string;
  unit?: string;
  slug: string;
}) => {
  const input = parseOrThrow(attributeValueSaveSchema, payload);

  if (input.id) {
    await updateAttributeValue(input.id, {
      attributeId: input.attributeId,
      label: input.label,
      value: input.value,
      unit: input.unit,
      slug: input.slug,
    });
  } else {
    await createAttributeValue({
      attributeId: input.attributeId,
      label: input.label,
      value: input.value,
      unit: input.unit,
      slug: input.slug,
    });
  }

  revalidateAdminPages();
  return getAttributesAdminData();
};

export const removeAttributeValueAction = async (valueId: string) => {
  const parsedValueId = parseOrThrow(idActionSchema, valueId);
  await deleteAttributeValue(parsedValueId);
  revalidateAdminPages();
  return getAttributesAdminData();
};

export const restoreAttributeValueAction = async (valueId: string) => {
  const parsedValueId = parseOrThrow(idActionSchema, valueId);
  await restoreAttributeValue(parsedValueId);
  revalidateAdminPages();
  return getAttributesAdminData();
};

export const hardDeleteAttributeValueAction = async (valueId: string) => {
  const parsedValueId = parseOrThrow(idActionSchema, valueId);
  await hardDeleteAttributeValue(parsedValueId);
  revalidateAdminPages();
  return getAttributesAdminData();
};
