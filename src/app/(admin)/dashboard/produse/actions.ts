"use server";

import { revalidatePath } from "next/cache";
import {
  adjustVariantStock,
  closeVariantPrice,
  deleteVariantAttribute,
  deleteVariantImage,
  getProductsListData,
  getVariantDetailsById,
  saveVariantAttribute,
  saveVariantImage,
  saveVariantPrice,
  saveWizardProduct,
  softDeleteProduct,
  updateProductBasic,
  updateVariantMeta,
} from "@/lib/services/products";
import { parseOrThrow } from "@/lib/validations/admin-actions";
import { z } from "zod";

const productsPath = "/dashboard/produse/vizualizare";

const revalidateProducts = () => {
  revalidatePath(productsPath);
  revalidatePath("/dashboard/produse/adauga");
};

const nonEmptyString = z.string().trim().min(1, "Camp obligatoriu.");
const positiveNumber = z.coerce.number().int().positive("ID invalid.");
const slugString = z
  .string()
  .trim()
  .min(1, "Slug obligatoriu.")
  .max(255, "Slug prea lung.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug invalid.");
const validDateTimeString = z
  .string()
  .trim()
  .min(1, "Data este obligatorie.")
  .refine((value) => !Number.isNaN(new Date(value).getTime()), "Data invalida.");

const wizardAttributeItemSchema = z
  .object({
    attributeId: positiveNumber.optional(),
    value: z.string().trim().optional(),
    valueId: positiveNumber.optional(),
    newAttribute: z
      .object({
        name: nonEmptyString.max(100),
        slug: slugString.max(100),
        valueType: z.enum(["text", "color", "number", "boolean"]).default("text"),
        isFilterable: z.boolean().default(true),
        isVisible: z.boolean().default(true),
      })
      .optional(),
    newValue: z
      .object({
        label: nonEmptyString.max(120),
        value: nonEmptyString.max(100),
        slug: slugString.max(100),
        unit: z.string().trim().max(20).optional(),
      })
      .optional(),
  })
  .superRefine((input, ctx) => {
    const hasExistingAttribute = typeof input.attributeId === "number";
    const hasNewAttribute = !!input.newAttribute;
    const hasExistingValue = typeof input.valueId === "number" || !!input.value;
    const hasNewValue = !!input.newValue;

    if (hasExistingAttribute === hasNewAttribute) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege un atribut existent sau creeaza unul nou.",
        path: ["attributeId"],
      });
    }

    if (hasExistingValue === hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege o valoare existenta sau creeaza una noua.",
        path: ["valueId"],
      });
    }

    if (hasNewAttribute && !hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pentru atribut nou trebuie sa adaugi si valoare noua.",
        path: ["newValue"],
      });
    }
  });

const saveWizardSchema = z.object({
  mode: z.enum(["existing", "new"]),
  productId: positiveNumber.optional(),
  product: z
    .object({
      name: nonEmptyString.max(255, "Numele produsului este prea lung."),
      description: z.string().trim().max(5000).optional(),
      metaTitle: z.string().trim().max(255).optional(),
      metaDescription: z.string().trim().max(500).optional(),
      slug: slugString,
      subcategoryId: positiveNumber,
      brandName: z.string().trim().max(255).optional(),
    })
    .optional(),
  variants: z
    .array(
      z.object({
        name: nonEmptyString.max(255, "Numele variantei este prea lung."),
        slug: slugString,
        sku: nonEmptyString.max(100),
        isActive: z.boolean(),
        isNew: z.boolean(),
        isTop: z.boolean(),
        stock: z.coerce.number().int().min(0),
        prices: z
          .array(
            z.object({
              value: z.coerce.number().positive(),
              type: z.enum(["standard", "reducere", "promo"]),
            }),
          )
          .min(1),
        images: z.array(
          z.object({
            url: z.string().trim(),
            alt: z.string().trim().max(255),
            isPrimary: z.boolean(),
          }),
        ),
        attributes: z.array(wizardAttributeItemSchema),
      }),
    )
    .min(1),
});

const updateProductSchema = z.object({
  productId: positiveNumber,
  name: nonEmptyString.max(255),
  slug: slugString,
  description: z.string().trim().max(5000).optional(),
  metaTitle: z.string().trim().max(255).optional(),
  metaDescription: z.string().trim().max(500).optional(),
});

const deleteProductSchema = z.object({ productId: positiveNumber });

const variantMetaSchema = z.object({
  variantId: positiveNumber,
  name: nonEmptyString.max(255, "Numele variantei este prea lung."),
  slug: slugString,
  sku: nonEmptyString.max(100),
  isActive: z.boolean(),
  isNew: z.boolean(),
  isTop: z.boolean(),
});

const variantPriceSchema = z.object({
  variantId: positiveNumber,
  priceId: positiveNumber.optional(),
  tip: z.enum(["standard", "reducere", "promo"]),
  valoare: z.coerce.number().positive(),
  valuta: nonEmptyString.max(10),
  validDin: validDateTimeString,
  validPana: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        !value || !value.trim() || !Number.isNaN(new Date(value).getTime()),
      "Data de sfarsit invalida.",
    ),
});

const closePriceSchema = z.object({
  variantId: positiveNumber,
  priceId: positiveNumber,
});

const stockSchema = z.object({
  variantId: positiveNumber,
  delta: z.coerce.number().int().refine((value) => value !== 0, "Delta nu poate fi 0."),
  motiv: z.enum(["manual", "comanda", "retur", "import"]),
  nota: z.string().trim().max(1000).optional(),
});

const imageSchema = z.object({
  variantId: positiveNumber,
  imageId: positiveNumber.optional(),
  url: nonEmptyString,
  alt: nonEmptyString.max(255),
  isPrimary: z.boolean(),
});

const deleteImageSchema = z.object({
  variantId: positiveNumber,
  imageId: positiveNumber,
});

const attributeSchema = z
  .object({
    variantId: positiveNumber,
    linkId: positiveNumber.optional(),
    attributeId: positiveNumber.optional(),
    valueId: positiveNumber.optional(),
    newAttribute: z
      .object({
        name: nonEmptyString.max(100),
        slug: slugString.max(100),
        valueType: z.enum(["text", "color", "number", "boolean"]).default("text"),
        isFilterable: z.boolean().default(true),
        isVisible: z.boolean().default(true),
      })
      .optional(),
    newValue: z
      .object({
        label: nonEmptyString.max(120),
        value: nonEmptyString.max(100),
        slug: slugString.max(100),
        unit: z.string().trim().max(20).optional(),
      })
      .optional(),
  })
  .superRefine((input, ctx) => {
    const hasExistingAttribute = typeof input.attributeId === "number";
    const hasNewAttribute = !!input.newAttribute;
    const hasExistingValue = typeof input.valueId === "number";
    const hasNewValue = !!input.newValue;

    if (hasExistingAttribute === hasNewAttribute) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege un atribut existent sau creeaza unul nou.",
        path: ["attributeId"],
      });
    }

    if (hasExistingValue === hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alege o valoare existenta sau creeaza una noua.",
        path: ["valueId"],
      });
    }

    if (hasNewAttribute && !hasNewValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pentru atribut nou trebuie sa adaugi si valoare noua.",
        path: ["newValue"],
      });
    }
  });

const deleteAttributeSchema = z.object({
  variantId: positiveNumber,
  linkId: positiveNumber,
});

export const saveWizardProductAction = async (payload: unknown) => {
  const input = parseOrThrow(saveWizardSchema, payload);
  const result = await saveWizardProduct(
    input.mode === "existing"
      ? {
          mode: "existing",
          productId: input.productId!,
          variants: input.variants,
        }
      : {
          mode: "new",
          product: input.product!,
          variants: input.variants,
        },
  );
  revalidateProducts();
  return result;
};

export const getProductsSnapshotAction = async () => {
  return getProductsListData();
};

export const updateProductBasicAction = async (payload: unknown) => {
  const input = parseOrThrow(updateProductSchema, payload);
  await updateProductBasic(input);
  revalidateProducts();
  return getProductsListData();
};

export const softDeleteProductAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteProductSchema, payload);
  await softDeleteProduct(input.productId);
  revalidateProducts();
  return getProductsListData();
};

const fetchVariantOrThrow = async (variantId: number) => {
  const snapshot = await getVariantDetailsById(variantId);
  if (!snapshot) {
    throw new Error("Varianta nu a fost gasita.");
  }
  revalidateProducts();
  revalidatePath(`/dashboard/produse/variante/${variantId}`);
  return snapshot;
};

export const updateVariantMetaAction = async (payload: unknown) => {
  const input = parseOrThrow(variantMetaSchema, payload);
  await updateVariantMeta(input);
  return fetchVariantOrThrow(input.variantId);
};

export const saveVariantPriceAction = async (payload: unknown) => {
  const input = parseOrThrow(variantPriceSchema, payload);
  await saveVariantPrice(input);
  return fetchVariantOrThrow(input.variantId);
};

export const closeVariantPriceAction = async (payload: unknown) => {
  const input = parseOrThrow(closePriceSchema, payload);
  await closeVariantPrice(input.priceId, input.variantId);
  return fetchVariantOrThrow(input.variantId);
};

export const adjustVariantStockAction = async (payload: unknown) => {
  const input = parseOrThrow(stockSchema, payload);
  await adjustVariantStock(input);
  return fetchVariantOrThrow(input.variantId);
};

export const saveVariantImageAction = async (payload: unknown) => {
  const input = parseOrThrow(imageSchema, payload);
  await saveVariantImage(input);
  return fetchVariantOrThrow(input.variantId);
};

export const deleteVariantImageAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteImageSchema, payload);
  await deleteVariantImage(input.variantId, input.imageId);
  return fetchVariantOrThrow(input.variantId);
};

export const saveVariantAttributeAction = async (payload: unknown) => {
  const input = parseOrThrow(attributeSchema, payload);
  await saveVariantAttribute(input);
  return fetchVariantOrThrow(input.variantId);
};

export const deleteVariantAttributeAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteAttributeSchema, payload);
  await deleteVariantAttribute(input.variantId, input.linkId);
  return fetchVariantOrThrow(input.variantId);
};
