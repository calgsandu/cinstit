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

const getAttributesSnapshot = async () => {
  revalidateAdminPages();
  return getAttributesAdminData();
};

const runAttributeIdMutation = async (
  rawId: string,
  mutation: (id: number) => Promise<void>,
) => {
  const parsedId = parseOrThrow(idActionSchema, rawId);
  await mutation(parsedId);
  return getAttributesSnapshot();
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

  return getAttributesSnapshot();
};

export const removeAttributeAction = async (attributeId: string) => {
  return runAttributeIdMutation(attributeId, deleteAttribute);
};

export const restoreAttributeAction = async (attributeId: string) => {
  return runAttributeIdMutation(attributeId, restoreAttribute);
};

export const hardDeleteAttributeAction = async (attributeId: string) => {
  return runAttributeIdMutation(attributeId, hardDeleteAttribute);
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

  return getAttributesSnapshot();
};

export const removeAttributeValueAction = async (valueId: string) => {
  return runAttributeIdMutation(valueId, deleteAttributeValue);
};

export const restoreAttributeValueAction = async (valueId: string) => {
  return runAttributeIdMutation(valueId, restoreAttributeValue);
};

export const hardDeleteAttributeValueAction = async (valueId: string) => {
  return runAttributeIdMutation(valueId, hardDeleteAttributeValue);
};
