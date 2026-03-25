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
} from "@/features/admin-attributes/server/attributes";
import {
  attributeSaveSchema,
  attributeValueSaveSchema,
  idActionSchema,
  parseOrThrow,
} from "@/lib/validations/admin-actions";
import { validateAdminInput } from "@/lib/admin/validation";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";

const attributesPath = "/dashboard/atribute";
const categoriesPath = "/dashboard/categorii";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-attributes",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 512 * 1024,
  perClientMax: 30,
  globalMax: 140,
});
const logAction = mutationGuard.log;

const revalidateAdminPages = () => {
  revalidatePath(attributesPath);
  revalidatePath(categoriesPath);
};

const getAttributesSnapshot = async () => {
  revalidateAdminPages();
  return getAttributesAdminData();
};

const runAttributeIdMutation = async (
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
    return getAttributesSnapshot();
  } catch (error) {
    logAction(mutationKey, "error", {
      id: parsedId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const saveAttributeAction = async (payload: {
  id?: string;
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
}) => {
  const input = validateAdminInput(attributeSaveSchema, payload, {
    summary: "Verifica datele atributului:",
    fieldMap: {
      id: "Atribut",
      name: "Atribut > Nume",
      slug: "Atribut > Slug",
      valueType: "Atribut > Tip valoare",
      isFilterable: "Atribut > Filtrabil",
      isVisible: "Atribut > Vizibil",
    },
  });
  const action = input.id ? "updateAttribute" : "createAttribute";
  return mutationGuard.runIdempotent(
    {
      action: "saveAttributeAction",
      payload: input,
      rateLimitKey: String(input.id ?? "new"),
    },
    async () => {
      try {
        if (input.id) {
          await updateAttribute(input.id, input);
        } else {
          await createAttribute(input);
        }
        logAction(action, "success", { id: input.id ?? null, slug: input.slug });
        return getAttributesSnapshot();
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

export const removeAttributeAction = async (attributeId: string) => {
  return runAttributeIdMutation("removeAttribute", attributeId, deleteAttribute);
};

export const restoreAttributeAction = async (attributeId: string) => {
  return runAttributeIdMutation(
    "restoreAttribute",
    attributeId,
    restoreAttribute,
  );
};

export const hardDeleteAttributeAction = async (attributeId: string) => {
  return runAttributeIdMutation(
    "hardDeleteAttribute",
    attributeId,
    hardDeleteAttribute,
  );
};

export const saveAttributeValueAction = async (payload: {
  id?: string;
  attributeId: string;
  label: string;
  value: string;
  unit?: string;
  slug: string;
}) => {
  const input = validateAdminInput(attributeValueSaveSchema, payload, {
    summary: "Verifica datele valorii:",
    fieldMap: {
      id: "Valoare",
      attributeId: "Valoare > Atribut",
      label: "Valoare > Eticheta",
      value: "Valoare > Valoare concreta",
      unit: "Valoare > Unitate",
      slug: "Valoare > Slug",
    },
  });
  const action = input.id ? "updateAttributeValue" : "createAttributeValue";
  return mutationGuard.runIdempotent(
    {
      action: "saveAttributeValueAction",
      payload: input,
      rateLimitKey: String(input.id ?? input.attributeId),
    },
    async () => {
      try {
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
        logAction(action, "success", {
          id: input.id ?? null,
          attributeId: input.attributeId,
          slug: input.slug,
        });
        return getAttributesSnapshot();
      } catch (error) {
        logAction(action, "error", {
          id: input.id ?? null,
          attributeId: input.attributeId,
          slug: input.slug,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const removeAttributeValueAction = async (valueId: string) => {
  return runAttributeIdMutation(
    "removeAttributeValue",
    valueId,
    deleteAttributeValue,
  );
};

export const restoreAttributeValueAction = async (valueId: string) => {
  return runAttributeIdMutation(
    "restoreAttributeValue",
    valueId,
    restoreAttributeValue,
  );
};

export const hardDeleteAttributeValueAction = async (valueId: string) => {
  return runAttributeIdMutation(
    "hardDeleteAttributeValue",
    valueId,
    hardDeleteAttributeValue,
  );
};
