"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  createBrand,
  adjustVariantStock,
  closeVariantPrice,
  hardDeleteVariant,
  deleteVariantAttribute,
  deleteVariantImage,
  hardDeleteProduct,
  restoreBrand,
  getVariantDetailsById,
  restoreProduct,
  restoreVariant,
  saveVariantAttribute,
  saveVariantImage,
  saveVariantPrice,
  saveWizardProduct,
  softDeleteBrand,
  softDeleteProduct,
  softDeleteVariant,
  updateBrand,
  updateProductBasic,
  updateVariantMeta,
} from "@/features/catalog/server";
import { assertProductCatalogCompliance } from "@/features/admin-products/server/product-compliance";
import { parseOrThrow } from "@/lib/validations/admin-actions";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import {
  getApprovedImageUrlValidationMessage,
  isApprovedImageUrl,
} from "@/lib/security/media-sources";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { recordAdminAuditLog } from "@/lib/server/admin-audit";
import { db } from "@/lib/db";
import { produse } from "@/lib/db/schema";
import { z } from "zod";

const productsPath = "/dashboard/produse/vizualizare";
const brandsPath = "/dashboard/produse/branduri";
const MAX_WIZARD_VARIANTS = 50;
const MAX_VARIANT_PRICES = 5;
const MAX_VARIANT_IMAGES = 20;
const MAX_VARIANT_ATTRIBUTES = 50;
const mutationGuard = createAdminMutationGuard({
  scope: "admin-products",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 2 * 1024 * 1024,
  perClientMax: 30,
  globalMax: 160,
});
const logAction = mutationGuard.log;

const revalidateProducts = () => {
  revalidatePath(productsPath);
  revalidatePath("/dashboard/produse/adauga");
  revalidatePath(brandsPath);
};

const nonEmptyString = z.string().trim().min(1, "Camp obligatoriu.");
const imageUrlSchema = z
  .string()
  .trim()
  .url("URL-ul imaginii este invalid.")
  .max(2048, "URL-ul imaginii este prea lung.")
  .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage());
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

const getProductAuditSnapshot = async (productId: number) => {
  const [row] = await db
    .select({
      id: produse.id,
      name: produse.nume,
      slug: produse.slug,
      deletedAt: produse.deletedAt,
    })
    .from(produse)
    .where(eq(produse.id, productId))
    .limit(1);

  return row
    ? {
        id: row.id,
        name: row.name,
        slug: row.slug,
        deletedAt: row.deletedAt,
      }
    : null;
};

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
      categoryId: positiveNumber,
      name: nonEmptyString.max(255, "Numele produsului este prea lung."),
      description: z.string().trim().max(5000).optional(),
      metaTitle: z.string().trim().max(255).optional(),
      metaDescription: z.string().trim().max(500).optional(),
      slug: slugString,
      subcategoryId: positiveNumber.optional(),
      brandName: z.string().trim().max(255).optional(),
      brandLogoUrl: z
        .string()
        .trim()
        .url()
        .max(2048)
        .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage())
        .optional(),
    })
    .optional(),
  variants: z
    .array(
      z.object({
        variantId: positiveNumber.optional(),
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
          .min(1)
          .max(
            MAX_VARIANT_PRICES,
            `Maximum ${MAX_VARIANT_PRICES} preturi per varianta.`,
          ),
        images: z
          .array(
          z.object({
            url: imageUrlSchema,
            alt: z.string().trim().max(255),
            isPrimary: z.boolean(),
          }),
          )
          .max(
            MAX_VARIANT_IMAGES,
            `Maximum ${MAX_VARIANT_IMAGES} imagini per varianta.`,
          ),
        attributes: z
          .array(wizardAttributeItemSchema)
          .max(
            MAX_VARIANT_ATTRIBUTES,
            `Maximum ${MAX_VARIANT_ATTRIBUTES} atribute per varianta.`,
          ),
      }),
    )
    .min(1)
    .max(MAX_WIZARD_VARIANTS, `Maximum ${MAX_WIZARD_VARIANTS} variante.`),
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
  url: imageUrlSchema,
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
const deleteVariantSchema = z.object({
  variantId: positiveNumber,
});
const brandSchema = z.object({
  name: nonEmptyString.max(255, "Numele brandului este prea lung."),
  slug: slugString,
  logoUrl: z
    .string()
    .trim()
    .url()
    .max(2048)
    .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage())
    .optional(),
});
const updateBrandSchema = brandSchema.extend({
  brandId: positiveNumber,
});
const brandIdSchema = z.object({
  brandId: positiveNumber,
});

const wizardFieldLabelMap: Record<string, string> = {
  productId: "Produs existent",
  product: "Produs",
  categoryId: "Categorie",
  name: "Nume",
  slug: "Slug",
  description: "Descriere",
  metaTitle: "Meta title",
  metaDescription: "Meta description",
  subcategoryId: "Subcategorie",
  brandName: "Brand",
  brandLogoUrl: "Logo brand",
  variants: "Variante",
  variantId: "ID varianta",
  sku: "SKU",
  stock: "Stoc",
  prices: "Preturi",
  value: "Valoare",
  type: "Tip",
  images: "Imagini",
  url: "URL imagine",
  alt: "Text alternativ",
  isPrimary: "Imagine principala",
  attributes: "Atribute",
  attributeId: "Atribut existent",
  valueId: "Valoare existenta",
  newAttribute: "Atribut nou",
  newValue: "Valoare noua",
  valueType: "Tip valoare",
  isFilterable: "Filtrabil",
  isVisible: "Vizibil",
  label: "Eticheta",
  unit: "Unitate",
};

const formatWizardIssuePath = (path: readonly PropertyKey[]) => {
  if (path.length === 0) return "Formular";

  const parts: string[] = [];
  let index = 0;

  while (index < path.length) {
    const segment = path[index];

    if (segment === "product") {
      parts.push("Produs");
      index += 1;
      continue;
    }

    if (segment === "productId") {
      parts.push("Produs existent");
      index += 1;
      continue;
    }

    if (segment === "variants" && typeof path[index + 1] === "number") {
      parts.push(`Varianta ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (segment === "prices" && typeof path[index + 1] === "number") {
      parts.push(`Pret ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (segment === "images" && typeof path[index + 1] === "number") {
      parts.push(`Imagine ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (segment === "attributes" && typeof path[index + 1] === "number") {
      parts.push(`Atribut ${Number(path[index + 1]) + 1}`);
      index += 2;
      continue;
    }

    if (typeof segment === "string") {
      parts.push(wizardFieldLabelMap[segment] ?? segment);
    }

    index += 1;
  }

  return parts.join(" > ");
};

const formatWizardValidationError = (error: z.ZodError) => {
  const lines = Array.from(
    new Set(
      error.issues.map((issue) => {
        const pathLabel = formatWizardIssuePath(issue.path);
        return pathLabel ? `${pathLabel}: ${issue.message}` : issue.message;
      }),
    ),
  );

  const visibleLines = lines.slice(0, 8);
  const extraCount = lines.length - visibleLines.length;

  return [
    "Verifica datele din wizard:",
    ...visibleLines.map((line, index) => `${index + 1}. ${line}`),
    ...(extraCount > 0 ? [`+ inca ${extraCount} probleme.`] : []),
  ].join("\n");
};

export const saveWizardProductAction = async (payload: unknown) => {
  const parsedInput = saveWizardSchema.safeParse(payload);
  if (!parsedInput.success) {
    throw new Error(formatWizardValidationError(parsedInput.error));
  }

  const input = parsedInput.data;
  assertProductCatalogCompliance([
    input.product?.name,
    input.product?.description,
    input.product?.brandName,
    ...input.variants.flatMap((variant) => [variant.name, variant.sku]),
  ]);
  return mutationGuard.runIdempotent(
    {
      action: "saveWizardProduct",
      payload: input,
      rateLimitKey: input.mode === "existing" ? String(input.productId ?? "existing") : "new",
    },
    async () => {
      try {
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
        logAction("saveWizardProduct", "success", {
          mode: input.mode,
          variants: input.variants.length,
          productId: result.productId,
        });
        return result;
      } catch (error) {
        logAction("saveWizardProduct", "error", {
          mode: input.mode,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const updateProductBasicAction = async (payload: unknown) => {
  const input = parseOrThrow(updateProductSchema, payload);
  assertProductCatalogCompliance([input.name, input.description]);
  await mutationGuard.enforce({
    action: "updateProductBasic",
    payload: input,
    rateLimitKey: String(input.productId),
  });
  try {
    await updateProductBasic(input);
    revalidateProducts();
    logAction("updateProductBasic", "success", { productId: input.productId });
    return { ok: true as const, productId: input.productId };
  } catch (error) {
    logAction("updateProductBasic", "error", {
      productId: input.productId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const createBrandAction = async (payload: unknown) => {
  const input = parseOrThrow(brandSchema, payload);
  assertProductCatalogCompliance([input.name]);
  await mutationGuard.enforce({
    action: "createBrand",
    payload: input,
    rateLimitKey: input.slug,
  });
  const result = await createBrand(input);
  revalidateProducts();
  return { ok: true as const, brandId: result.id };
};

export const updateBrandAction = async (payload: unknown) => {
  const input = parseOrThrow(updateBrandSchema, payload);
  assertProductCatalogCompliance([input.name]);
  await mutationGuard.enforce({
    action: "updateBrand",
    payload: input,
    rateLimitKey: String(input.brandId),
  });
  const result = await updateBrand(input);
  revalidateProducts();
  return { ok: true as const, brandId: result.id };
};

export const softDeleteBrandAction = async (payload: unknown) => {
  const input = parseOrThrow(brandIdSchema, payload);
  await mutationGuard.enforce({
    action: "softDeleteBrand",
    payload: input,
    rateLimitKey: String(input.brandId),
  });
  const result = await softDeleteBrand(input.brandId);
  revalidateProducts();
  return { ok: true as const, brandId: result.id };
};

export const restoreBrandAction = async (payload: unknown) => {
  const input = parseOrThrow(brandIdSchema, payload);
  await mutationGuard.enforce({
    action: "restoreBrand",
    payload: input,
    rateLimitKey: String(input.brandId),
  });
  const result = await restoreBrand(input.brandId);
  revalidateProducts();
  return { ok: true as const, brandId: result.id };
};

export const softDeleteProductAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteProductSchema, payload);
  await mutationGuard.enforce({
    action: "softDeleteProduct",
    payload: input,
    rateLimitKey: String(input.productId),
  });
  try {
    const adminUser = await assertAuthenticatedAdminUser();
    const before = await getProductAuditSnapshot(input.productId);
    await softDeleteProduct(input.productId);
    const after = await getProductAuditSnapshot(input.productId);
    await recordAdminAuditLog({
      actorUserId: adminUser.id,
      action: "product_soft_deleted",
      targetType: "product",
      targetId: input.productId,
      before,
      after,
    });
    revalidateProducts();
    logAction("softDeleteProduct", "success", { productId: input.productId });
    return { ok: true as const, productId: input.productId };
  } catch (error) {
    logAction("softDeleteProduct", "error", {
      productId: input.productId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const softDeleteVariantAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteVariantSchema, payload);
  await mutationGuard.enforce({
    action: "softDeleteVariant",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await softDeleteVariant(input.variantId);
    revalidateProducts();
    logAction("softDeleteVariant", "success", { variantId: input.variantId });
    return { ok: true as const, variantId: input.variantId };
  } catch (error) {
    logAction("softDeleteVariant", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const restoreVariantAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteVariantSchema, payload);
  await mutationGuard.enforce({
    action: "restoreVariant",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await restoreVariant(input.variantId);
    revalidateProducts();
    logAction("restoreVariant", "success", { variantId: input.variantId });
    return { ok: true as const, variantId: input.variantId };
  } catch (error) {
    logAction("restoreVariant", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const hardDeleteVariantAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteVariantSchema, payload);
  await mutationGuard.enforce({
    action: "hardDeleteVariant",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await hardDeleteVariant(input.variantId);
    revalidateProducts();
    logAction("hardDeleteVariant", "success", { variantId: input.variantId });
    return { ok: true as const, variantId: input.variantId };
  } catch (error) {
    logAction("hardDeleteVariant", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const softDeleteVariantDetailsAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteVariantSchema, payload);
  await mutationGuard.enforce({
    action: "softDeleteVariantDetails",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await softDeleteVariant(input.variantId);
    logAction("softDeleteVariantDetails", "success", {
      variantId: input.variantId,
    });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("softDeleteVariantDetails", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const restoreVariantDetailsAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteVariantSchema, payload);
  await mutationGuard.enforce({
    action: "restoreVariantDetails",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await restoreVariant(input.variantId);
    logAction("restoreVariantDetails", "success", {
      variantId: input.variantId,
    });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("restoreVariantDetails", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const hardDeleteVariantDetailsAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteVariantSchema, payload);
  await mutationGuard.enforce({
    action: "hardDeleteVariantDetails",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await hardDeleteVariant(input.variantId);
    logAction("hardDeleteVariantDetails", "success", {
      variantId: input.variantId,
    });
    revalidateProducts();
    revalidatePath(`/dashboard/produse/variante/${input.variantId}`);
    return { success: true };
  } catch (error) {
    logAction("hardDeleteVariantDetails", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const restoreProductAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteProductSchema, payload);
  await mutationGuard.enforce({
    action: "restoreProduct",
    payload: input,
    rateLimitKey: String(input.productId),
  });
  try {
    const adminUser = await assertAuthenticatedAdminUser();
    const before = await getProductAuditSnapshot(input.productId);
    await restoreProduct(input.productId);
    const after = await getProductAuditSnapshot(input.productId);
    await recordAdminAuditLog({
      actorUserId: adminUser.id,
      action: "product_restored",
      targetType: "product",
      targetId: input.productId,
      before,
      after,
    });
    revalidateProducts();
    logAction("restoreProduct", "success", { productId: input.productId });
    return { ok: true as const, productId: input.productId };
  } catch (error) {
    logAction("restoreProduct", "error", {
      productId: input.productId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const hardDeleteProductAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteProductSchema, payload);
  await mutationGuard.enforce({
    action: "hardDeleteProduct",
    payload: input,
    rateLimitKey: String(input.productId),
  });
  try {
    const adminUser = await assertAuthenticatedAdminUser();
    const before = await getProductAuditSnapshot(input.productId);
    await hardDeleteProduct(input.productId);
    await recordAdminAuditLog({
      actorUserId: adminUser.id,
      action: "product_hard_deleted",
      targetType: "product",
      targetId: input.productId,
      before,
      after: null,
    });
    revalidateProducts();
    logAction("hardDeleteProduct", "success", { productId: input.productId });
    return { ok: true as const, productId: input.productId };
  } catch (error) {
    logAction("hardDeleteProduct", "error", {
      productId: input.productId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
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
  await mutationGuard.enforce({
    action: "updateVariantMeta",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await updateVariantMeta(input);
    logAction("updateVariantMeta", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("updateVariantMeta", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const saveVariantPriceAction = async (payload: unknown) => {
  const input = parseOrThrow(variantPriceSchema, payload);
  await mutationGuard.enforce({
    action: "saveVariantPrice",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await saveVariantPrice(input);
    logAction("saveVariantPrice", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("saveVariantPrice", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const closeVariantPriceAction = async (payload: unknown) => {
  const input = parseOrThrow(closePriceSchema, payload);
  await mutationGuard.enforce({
    action: "closeVariantPrice",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await closeVariantPrice(input.priceId, input.variantId);
    logAction("closeVariantPrice", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("closeVariantPrice", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const adjustVariantStockAction = async (payload: unknown) => {
  const input = parseOrThrow(stockSchema, payload);
  await mutationGuard.enforce({
    action: "adjustVariantStock",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    const adminUser = await assertAuthenticatedAdminUser();
    const before = await getVariantDetailsById(input.variantId);
    await adjustVariantStock(input);
    const after = await getVariantDetailsById(input.variantId);
    await recordAdminAuditLog({
      actorUserId: adminUser.id,
      action: "variant_stock_adjusted",
      targetType: "variant",
      targetId: input.variantId,
      before: before
        ? {
            productId: before.varianta.produs.id,
            sku: before.varianta.sku,
            currentStock: before.stoc.curent,
          }
        : null,
      after: after
        ? {
            productId: after.varianta.produs.id,
            sku: after.varianta.sku,
            currentStock: after.stoc.curent,
            delta: input.delta,
            note: input.nota ?? null,
          }
        : {
            delta: input.delta,
            note: input.nota ?? null,
          },
    });
    logAction("adjustVariantStock", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("adjustVariantStock", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const saveVariantImageAction = async (payload: unknown) => {
  const input = parseOrThrow(imageSchema, payload);
  await mutationGuard.enforce({
    action: "saveVariantImage",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await saveVariantImage(input);
    logAction("saveVariantImage", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("saveVariantImage", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const deleteVariantImageAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteImageSchema, payload);
  await mutationGuard.enforce({
    action: "deleteVariantImage",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await deleteVariantImage(input.variantId, input.imageId);
    logAction("deleteVariantImage", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("deleteVariantImage", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const saveVariantAttributeAction = async (payload: unknown) => {
  const input = parseOrThrow(attributeSchema, payload);
  await mutationGuard.enforce({
    action: "saveVariantAttribute",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await saveVariantAttribute(input);
    logAction("saveVariantAttribute", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("saveVariantAttribute", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};

export const deleteVariantAttributeAction = async (payload: unknown) => {
  const input = parseOrThrow(deleteAttributeSchema, payload);
  await mutationGuard.enforce({
    action: "deleteVariantAttribute",
    payload: input,
    rateLimitKey: String(input.variantId),
  });
  try {
    await deleteVariantAttribute(input.variantId, input.linkId);
    logAction("deleteVariantAttribute", "success", { variantId: input.variantId });
    return fetchVariantOrThrow(input.variantId);
  } catch (error) {
    logAction("deleteVariantAttribute", "error", {
      variantId: input.variantId,
      message: error instanceof Error ? error.message : "unknown_error",
    });
    throw error;
  }
};
