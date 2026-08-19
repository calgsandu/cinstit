import { z } from "zod";
import { isLucideCategoryIconValue } from "@/lib/icons/category-icons";
import {
  getApprovedImageUrlValidationMessage,
  isApprovedImageUrl,
} from "@/lib/security/media-sources";
import {
  ATTRIBUTE_NAME_MAX_LENGTH,
  ATTRIBUTE_SLUG_MAX_LENGTH,
  ATTRIBUTE_UNIT_MAX_LENGTH,
  ATTRIBUTE_VALUE_LABEL_MAX_LENGTH,
  ATTRIBUTE_VALUE_MAX_LENGTH,
} from "@/lib/constants/catalog-field-limits";
export { parseOrThrow } from "@/lib/utils/normalizers";

const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug-ul este obligatoriu.")
  .max(255, "Slug-ul este prea lung.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug invalid.");

const positiveIdStringSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, "ID invalid.")
  .transform((value) => Number(value))
  .refine((value) => Number.isInteger(value) && value > 0, "ID invalid.");

const optionalLongTextSchema = z
  .string()
  .trim()
  .max(500, "Camp prea lung.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalCategoryIconSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) => !value || isLucideCategoryIconValue(value),
    "Iconita trebuie sa fie o cheie Lucide valida sau un data URL SVG Lucide valid.",
  );

const optionalMetaTitleSchema = z
  .string()
  .trim()
  .max(255, "Meta title este prea lung.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL-ul este prea lung.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) => !value || isApprovedImageUrl(value),
    getApprovedImageUrlValidationMessage(),
  );

const imageUrlSchema = z
  .string()
  .trim()
  .url("URL-ul imaginii este invalid.")
  .max(2048, "URL-ul imaginii este prea lung.")
  .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage())
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalCampaignHrefSchema = z
  .string()
  .trim()
  .max(2048, "Linkul este prea lung.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) =>
      !value ||
      value.startsWith("/") ||
      /^https?:\/\//i.test(value),
    "Linkul trebuie sa fie un path intern care incepe cu / sau un URL complet http/https.",
  );

const requiredNameSchema = z
  .string()
  .trim()
  .min(1, "Numele este obligatoriu.")
  .max(255, "Numele este prea lung.");

const requiredValueSchema = z
  .string()
  .trim()
  .min(1, "Valoarea este obligatorie.")
  .max(ATTRIBUTE_VALUE_MAX_LENGTH, "Valoarea este prea lunga.");

export const attributeValueTypeSchema = z.enum(
  ["text", "color", "number", "boolean"],
  {
  message: "Tipul valorii este invalid.",
});

const optionalUnitSchema = z
  .string()
  .trim()
  .max(ATTRIBUTE_UNIT_MAX_LENGTH, "Unitatea este prea lunga.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const categorySaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  name: requiredNameSchema,
  slug: slugSchema,
  icon: optionalCategoryIconSchema,
  image: optionalUrlSchema,
  metaTitle: optionalMetaTitleSchema,
  metaDescription: optionalLongTextSchema,
  showOnHome: z.boolean().optional(),
});

export const subcategorySaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  categoryId: positiveIdStringSchema,
  name: requiredNameSchema,
  slug: slugSchema,
  metaTitle: optionalMetaTitleSchema,
  metaDescription: optionalLongTextSchema,
});

export const subcategoryAttributesSaveSchema = z.object({
  subcategoryId: positiveIdStringSchema,
  attributeIds: z.array(positiveIdStringSchema),
});

export const categoryAttributeCreateSchema = z.object({
  name: requiredNameSchema.max(ATTRIBUTE_NAME_MAX_LENGTH, "Numele atributului este prea lung."),
  slug: slugSchema.max(ATTRIBUTE_SLUG_MAX_LENGTH, "Slug-ul atributului este prea lung."),
  valueType: attributeValueTypeSchema,
  isFilterable: z.boolean(),
  isVisible: z.boolean(),
  values: z
    .array(
      z.object({
        label: requiredNameSchema.max(ATTRIBUTE_VALUE_LABEL_MAX_LENGTH, "Eticheta valorii este prea lunga."),
        value: requiredValueSchema.max(ATTRIBUTE_VALUE_MAX_LENGTH, "Valoarea este prea lunga."),
        unit: optionalUnitSchema,
        slug: slugSchema.max(ATTRIBUTE_SLUG_MAX_LENGTH, "Slug-ul valorii este prea lung."),
      }),
    )
    .min(1, "Adauga cel putin o valoare pentru atribut."),
});

export const attributeSaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  name: requiredNameSchema.max(ATTRIBUTE_NAME_MAX_LENGTH, "Numele atributului este prea lung."),
  slug: slugSchema.max(ATTRIBUTE_SLUG_MAX_LENGTH, "Slug-ul atributului este prea lung."),
  valueType: attributeValueTypeSchema,
  isFilterable: z.boolean(),
  isVisible: z.boolean(),
});

export const attributeValueSaveSchema = z.object({
  id: positiveIdStringSchema.optional(),
  attributeId: positiveIdStringSchema,
  label: requiredNameSchema.max(ATTRIBUTE_VALUE_LABEL_MAX_LENGTH, "Eticheta valorii este prea lunga."),
  value: requiredValueSchema.max(ATTRIBUTE_VALUE_MAX_LENGTH, "Valoarea este prea lunga."),
  unit: optionalUnitSchema,
  slug: slugSchema.max(ATTRIBUTE_SLUG_MAX_LENGTH, "Slug-ul valorii este prea lung."),
});

export const idActionSchema = positiveIdStringSchema;

export const moveCategoryOrderSchema = z.object({
  categoryId: positiveIdStringSchema,
  direction: z.enum(["up", "down"], { message: "Directie invalida." }),
});

export const reorderCategoriesSchema = z.object({
  orderedIds: z
    .array(positiveIdStringSchema)
    .min(1, "Lista este goala.")
    .max(1000, "Prea multe categorii in lista."),
});

export const reorderSubcategoriesSchema = z.object({
  categoryId: positiveIdStringSchema,
  orderedIds: z
    .array(positiveIdStringSchema)
    .min(1, "Lista este goala.")
    .max(1000, "Prea multe subcategorii in lista."),
});

const validDateTimeStringSchema = z
  .string()
  .trim()
  .min(1, "Data este obligatorie.")
  .refine((value) => !Number.isNaN(new Date(value).getTime()), "Data invalida.");

export const heroCampaignSaveSchema = z
  .object({
    id: positiveIdStringSchema.optional(),
    name: requiredNameSchema,
    href: optionalCampaignHrefSchema,
    desktopImageUrl: imageUrlSchema,
    mobileImageUrl: imageUrlSchema,
    startsAt: validDateTimeStringSchema,
    endsAt: validDateTimeStringSchema,
    sortOrder: z.coerce
      .number()
      .int("Ordinea trebuie sa fie un numar intreg.")
      .min(0, "Ordinea nu poate fi negativa.")
      .max(9999, "Ordinea este prea mare."),
    isEnabled: z.boolean().default(true),
  })
  .superRefine((input, ctx) => {
    if (!input.desktopImageUrl && !input.mobileImageUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Adauga cel putin o imagine pentru campanie.",
        path: ["desktopImageUrl"],
      });
    }

    const startsAt = new Date(input.startsAt).getTime();
    const endsAt = new Date(input.endsAt).getTime();
    if (Number.isFinite(startsAt) && Number.isFinite(endsAt) && endsAt < startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Data de sfarsit trebuie sa fie dupa data de start.",
        path: ["endsAt"],
      });
    }
  });

export const heroCampaignToggleSchema = z.object({
  id: positiveIdStringSchema,
  isEnabled: z.boolean(),
});
