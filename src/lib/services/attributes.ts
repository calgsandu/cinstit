import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  atribute,
  subcategoriiAtribute,
  valoriAtribute,
  varianteProduseAtribute,
} from "@/lib/db/schema";

export type AdminAttributeValue = {
  id: string;
  label: string;
  value: string;
  unit?: string;
  slug: string;
  usageCount: number;
  isActive: boolean;
};

export type AdminAttribute = {
  id: string;
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  isActive: boolean;
  linkedSubcategoriesCount: number;
  linkedVariantsCount: number;
  values: AdminAttributeValue[];
};

export type AttributesAdminData = {
  attributes: AdminAttribute[];
};

const normalizeRequired = (value: string, label: string) => {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label} este obligatoriu.`);
  }
  return trimmed;
};

const normalizeOptional = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const ensureValueMatchesType = ({
  type,
  value,
}: {
  type: "text" | "color" | "number" | "boolean";
  value: string;
}) => {
  const normalized = value.trim();

  if (type === "color") {
    if (!/^#(?:[0-9a-fA-F]{3}){1,2}$/.test(normalized)) {
      throw new Error("Pentru tipul culoare, valoarea trebuie sa fie HEX (ex: #123FA4).");
    }
    return;
  }

  if (type === "number") {
    if (!/^-?\d+([.,]\d+)?$/.test(normalized)) {
      throw new Error("Pentru tipul numeric, valoarea trebuie sa fie numar.");
    }
    return;
  }

  if (type === "boolean") {
    const validValues = ["true", "false", "1", "0", "da", "nu", "yes", "no"];
    if (!validValues.includes(normalized.toLowerCase())) {
      throw new Error(
        "Pentru tipul boolean, foloseste true/false (sau 1/0).",
      );
    }
  }
};

const getAttributeType = async (attributeId: number) => {
  const rows = await db
    .select({ tipValoare: atribute.tipValoare, deletedAt: atribute.deletedAt })
    .from(atribute)
    .where(eq(atribute.id, attributeId))
    .limit(1);

  const attribute = rows[0];
  if (!attribute) {
    throw new Error("Atributul nu a fost gasit.");
  }
  if (attribute.deletedAt) {
    throw new Error("Atributul este inactiv.");
  }
  return attribute.tipValoare;
};

const ensureAttributeNotUsed = async (attributeId: number) => {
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
};

const ensureAttributeValueNotUsed = async (valueId: number) => {
  const usage = await db
    .select({ total: count(varianteProduseAtribute.id) })
    .from(varianteProduseAtribute)
    .where(eq(varianteProduseAtribute.valoareAtributId, valueId));

  const usedInVariants = Number(usage[0]?.total ?? 0);
  if (usedInVariants > 0) {
    throw new Error(
      "Valoarea este folosita de variante produse si nu poate fi stearsa.",
    );
  }
};

export const getAttributesAdminData = async (): Promise<AttributesAdminData> => {
  const [attributeRows, valueRows, subcategoryUsageRows, variantUsageRows, valueUsageRows] =
    await Promise.all([
      db.select().from(atribute),
      db.select().from(valoriAtribute),
      db
        .select({
          attributeId: subcategoriiAtribute.atributId,
          total: count(subcategoriiAtribute.id),
        })
        .from(subcategoriiAtribute)
        .groupBy(subcategoriiAtribute.atributId),
      db
        .select({
          attributeId: varianteProduseAtribute.atributId,
          total: count(varianteProduseAtribute.id),
        })
        .from(varianteProduseAtribute)
        .groupBy(varianteProduseAtribute.atributId),
      db
        .select({
          valueId: varianteProduseAtribute.valoareAtributId,
          total: count(varianteProduseAtribute.id),
        })
        .from(varianteProduseAtribute)
        .groupBy(varianteProduseAtribute.valoareAtributId),
    ]);

  const subcategoryUsageByAttributeId = new Map<number, number>(
    subcategoryUsageRows.map((item) => [item.attributeId, Number(item.total)]),
  );
  const variantUsageByAttributeId = new Map<number, number>(
    variantUsageRows.map((item) => [item.attributeId, Number(item.total)]),
  );
  const usageByValueId = new Map<number, number>(
    valueUsageRows.map((item) => [item.valueId, Number(item.total)]),
  );

  const valuesByAttributeId = new Map<number, AdminAttributeValue[]>();
  for (const value of valueRows) {
    const bucket = valuesByAttributeId.get(value.atributId) ?? [];
    bucket.push({
      id: String(value.id),
      label: value.eticheta,
      value: value.valoare,
      unit: value.unitate ?? undefined,
      slug: value.slug,
      usageCount: usageByValueId.get(value.id) ?? 0,
      isActive: !value.deletedAt,
    });
    valuesByAttributeId.set(value.atributId, bucket);
  }

  const attributes: AdminAttribute[] = attributeRows.map((attribute) => ({
    id: String(attribute.id),
    name: attribute.nume,
    slug: attribute.slug,
    valueType: attribute.tipValoare,
    isFilterable: attribute.esteFiltrabil ?? true,
    isVisible: attribute.esteVizibil ?? true,
    isActive: !attribute.deletedAt,
    linkedSubcategoriesCount: subcategoryUsageByAttributeId.get(attribute.id) ?? 0,
    linkedVariantsCount: variantUsageByAttributeId.get(attribute.id) ?? 0,
    values: valuesByAttributeId.get(attribute.id) ?? [],
  }));

  attributes.sort((left, right) => {
    const leftActive = left.isActive ? 1 : 0;
    const rightActive = right.isActive ? 1 : 0;
    if (leftActive !== rightActive) {
      return rightActive - leftActive;
    }
    return left.name.localeCompare(right.name);
  });
  attributes.forEach((attribute) => {
    attribute.values.sort((left, right) => {
      const leftActive = left.isActive ? 1 : 0;
      const rightActive = right.isActive ? 1 : 0;
      if (leftActive !== rightActive) {
        return rightActive - leftActive;
      }
      return left.label.localeCompare(right.label);
    });
  });

  return { attributes };
};

export const createAttribute = async (payload: {
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
}) => {
  const [created] = await db
    .insert(atribute)
    .values({
      nume: normalizeRequired(payload.name, "Numele atributului"),
      slug: normalizeRequired(payload.slug, "Slug-ul atributului"),
      tipValoare: payload.valueType,
      esteFiltrabil: payload.isFilterable,
      esteVizibil: payload.isVisible,
    })
    .returning({ id: atribute.id });

  if (!created) {
    throw new Error("Nu s-a putut crea atributul.");
  }

  return created.id;
};

export const updateAttribute = async (
  attributeId: number,
  payload: {
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
  },
) => {
  await db
    .update(atribute)
    .set({
      nume: normalizeRequired(payload.name, "Numele atributului"),
      slug: normalizeRequired(payload.slug, "Slug-ul atributului"),
      tipValoare: payload.valueType,
      esteFiltrabil: payload.isFilterable,
      esteVizibil: payload.isVisible,
    })
    .where(and(eq(atribute.id, attributeId), isNull(atribute.deletedAt)));
};

export const deleteAttribute = async (attributeId: number) => {
  await ensureAttributeNotUsed(attributeId);

  const deletedAt = new Date().toISOString();
  await db
    .update(atribute)
    .set({ deletedAt })
    .where(and(eq(atribute.id, attributeId), isNull(atribute.deletedAt)));

  await db
    .update(valoriAtribute)
    .set({ deletedAt })
    .where(and(eq(valoriAtribute.atributId, attributeId), isNull(valoriAtribute.deletedAt)));
};

export const restoreAttribute = async (attributeId: number) => {
  await db
    .update(atribute)
    .set({ deletedAt: null })
    .where(eq(atribute.id, attributeId));

  await db
    .update(valoriAtribute)
    .set({ deletedAt: null })
    .where(eq(valoriAtribute.atributId, attributeId));
};

export const hardDeleteAttribute = async (attributeId: number) => {
  await ensureAttributeNotUsed(attributeId);
  await db.delete(atribute).where(eq(atribute.id, attributeId));
};

export const createAttributeValue = async (payload: {
  attributeId: number;
  label: string;
  value: string;
  unit?: string;
  slug: string;
}) => {
  const attributeType = await getAttributeType(payload.attributeId);
  const normalizedValue = normalizeRequired(payload.value, "Valoarea");
  ensureValueMatchesType({ type: attributeType, value: normalizedValue });

  const [created] = await db
    .insert(valoriAtribute)
    .values({
      atributId: payload.attributeId,
      eticheta: normalizeRequired(payload.label, "Eticheta"),
      valoare: normalizedValue,
      unitate: normalizeOptional(payload.unit),
      slug: normalizeRequired(payload.slug, "Slug-ul valorii"),
    })
    .returning({ id: valoriAtribute.id });

  if (!created) {
    throw new Error("Nu s-a putut crea valoarea atributului.");
  }

  return created.id;
};

export const updateAttributeValue = async (
  valueId: number,
  payload: {
    attributeId: number;
    label: string;
    value: string;
    unit?: string;
    slug: string;
  },
) => {
  const attributeType = await getAttributeType(payload.attributeId);
  const normalizedValue = normalizeRequired(payload.value, "Valoarea");
  ensureValueMatchesType({ type: attributeType, value: normalizedValue });

  await db
    .update(valoriAtribute)
    .set({
      eticheta: normalizeRequired(payload.label, "Eticheta"),
      valoare: normalizedValue,
      unitate: normalizeOptional(payload.unit),
      slug: normalizeRequired(payload.slug, "Slug-ul valorii"),
    })
    .where(
      and(
        eq(valoriAtribute.id, valueId),
        eq(valoriAtribute.atributId, payload.attributeId),
        isNull(valoriAtribute.deletedAt),
      ),
    );
};

export const deleteAttributeValue = async (valueId: number) => {
  await ensureAttributeValueNotUsed(valueId);

  const deletedAt = new Date().toISOString();
  await db
    .update(valoriAtribute)
    .set({ deletedAt })
    .where(and(eq(valoriAtribute.id, valueId), isNull(valoriAtribute.deletedAt)));
};

export const restoreAttributeValue = async (valueId: number) => {
  await db
    .update(valoriAtribute)
    .set({ deletedAt: null })
    .where(eq(valoriAtribute.id, valueId));
};

export const hardDeleteAttributeValue = async (valueId: number) => {
  await ensureAttributeValueNotUsed(valueId);
  await db.delete(valoriAtribute).where(eq(valoriAtribute.id, valueId));
};
