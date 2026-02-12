import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug-ul este obligatoriu.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug invalid.");

const positiveIdStringSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, "ID invalid.")
  .transform((value) => Number(value))
  .refine((value) => Number.isInteger(value) && value > 0, "ID invalid.");

const optionalTextSchema = z
  .string()
  .trim()
  .max(500, "Camp prea lung.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const requiredNameSchema = z
  .string()
  .trim()
  .min(1, "Numele este obligatoriu.")
  .max(255, "Numele este prea lung.");

const requiredValueSchema = z
  .string()
  .trim()
  .min(1, "Valoarea este obligatorie.")
  .max(100, "Valoarea este prea lunga.");

export const attributeValueTypeSchema = z.enum(
  ["text", "color", "number", "boolean"],
  {
  message: "Tipul valorii este invalid.",
});

const optionalUnitSchema = z
  .string()
  .trim()
  .max(20, "Unitatea este prea lunga.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const categorySaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  name: requiredNameSchema,
  slug: slugSchema,
  icon: optionalTextSchema,
  image: optionalTextSchema,
  metaTitle: optionalTextSchema,
  metaDescription: optionalTextSchema,
});

export const subcategorySaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  categoryId: positiveIdStringSchema,
  name: requiredNameSchema,
  slug: slugSchema,
  metaTitle: optionalTextSchema,
  metaDescription: optionalTextSchema,
});

export const subcategoryAttributesSaveSchema = z.object({
  subcategoryId: positiveIdStringSchema,
  attributeIds: z.array(positiveIdStringSchema),
});

export const categoryAttributeCreateSchema = z.object({
  name: requiredNameSchema.max(100, "Numele atributului este prea lung."),
  slug: slugSchema.max(100, "Slug-ul atributului este prea lung."),
  valueType: attributeValueTypeSchema,
  isFilterable: z.boolean(),
  isVisible: z.boolean(),
  values: z
    .array(
      z.object({
        label: requiredNameSchema.max(120, "Eticheta valorii este prea lunga."),
        value: requiredValueSchema,
        unit: optionalUnitSchema,
        slug: slugSchema.max(100, "Slug-ul valorii este prea lung."),
      }),
    )
    .min(1, "Adauga cel putin o valoare pentru atribut."),
});

export const attributeSaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  name: requiredNameSchema.max(100, "Numele atributului este prea lung."),
  slug: slugSchema.max(100, "Slug-ul atributului este prea lung."),
  valueType: attributeValueTypeSchema,
  isFilterable: z.boolean(),
  isVisible: z.boolean(),
});

export const attributeValueSaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  attributeId: positiveIdStringSchema,
  label: requiredNameSchema.max(120, "Eticheta valorii este prea lunga."),
  value: requiredValueSchema,
  unit: optionalUnitSchema,
  slug: slugSchema.max(100, "Slug-ul valorii este prea lung."),
});

export const idActionSchema = positiveIdStringSchema;

export const parseOrThrow = <T>(
  schema: z.ZodType<T>,
  input: unknown,
): T => {
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    return parsed.data;
  }

  const firstIssue = parsed.error.issues[0];
  throw new Error(firstIssue?.message ?? "Date invalide.");
};
