"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  createBrand,
  adjustVariantStock,
  closeVariantPrice,
  hardDeleteBrand,
  hardDeleteVariant,
  deleteVariantAttribute,
  deleteVariantImage,
  getSiblingVariantImages,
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
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { recordAdminAuditLog } from "@/lib/server/admin-audit";
import { db } from "@/lib/db";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";
import { produse } from "@/lib/db/schema";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import {
  attributeSchema,
  brandFieldLabelMap,
  brandIdSchema,
  brandSchema,
  closePriceSchema,
  deleteAttributeSchema,
  deleteImageSchema,
  deleteProductSchema,
  deleteVariantSchema,
  formatWizardIssuePath,
  imageFieldLabelMap,
  imageSchema,
  saveWizardSchema,
  stockFieldLabelMap,
  stockSchema,
  updateBrandSchema,
  updateProductSchema,
  variantAttributeFieldLabelMap,
  variantMetaFieldLabelMap,
  variantMetaSchema,
  variantPriceFieldLabelMap,
  variantPriceSchema,
  productFieldLabelMap,
} from "@/features/admin-products/validation";
import {
  createAdminValidationResult,
  formatAdminValidationToast,
  validateAdminInput,
} from "@/lib/admin/validation";

const productsPath = "/dashboard/produse/vizualizare";
const brandsPath = "/dashboard/produse/branduri";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-products",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 8 * 1024 * 1024,
  perClientMax: 30,
  globalMax: 160,
});
const logAction = mutationGuard.log;

type WizardActionFailure = {
  ok: false;
  message: string;
  lines?: string[];
  fieldErrors?: Record<string, string[]>;
};

type WizardActionSuccess = Awaited<ReturnType<typeof saveWizardProduct>> & {
  ok: true;
};

const revalidateProducts = () => {
  revalidatePath(productsPath);
  revalidatePath("/dashboard/produse/adauga");
  revalidatePath(brandsPath);
  revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
  void purgeCloudflareStorefrontCache();
};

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

export const saveWizardProductAction = async (
  payload: unknown,
): Promise<WizardActionSuccess | WizardActionFailure> => {
  const parsedInput = saveWizardSchema.safeParse(payload);
  if (!parsedInput.success) {
    const result = createAdminValidationResult(parsedInput.error, {
      summary: "Verifica datele din wizard:",
      formatPath: formatWizardIssuePath,
    });
    return {
      ok: false,
      message: formatAdminValidationToast(result),
      lines: result.lines,
      fieldErrors: result.fieldErrors,
    };
  }

  const input = parsedInput.data;

  try {
    assertProductCatalogCompliance([
      input.product?.name,
      input.product?.description,
      input.product?.brandName,
      ...input.variants.flatMap((variant) => [variant.name, variant.sku]),
    ]);
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "Datele produsului nu respecta regulile catalogului.",
    };
  }

  try {
    const result = await mutationGuard.runIdempotent(
      {
        action: "saveWizardProduct",
        payload: input,
        rateLimitKey:
          input.mode === "existing" ? String(input.productId ?? "existing") : "new",
      },
      async () => {
        try {
          const saved = await saveWizardProduct(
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
            productId: saved.productId,
          });
          return saved;
        } catch (error) {
          logAction("saveWizardProduct", "error", {
            mode: input.mode,
            message: error instanceof Error ? error.message : "unknown_error",
          });
          throw error;
        }
      },
    );

    return { ok: true, ...result };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "Nu s-a putut salva produsul.",
    };
  }
};

export const updateProductBasicAction = async (payload: unknown) => {
  const input = validateAdminInput(updateProductSchema, payload, {
    summary: "Verifica datele produsului:",
    fieldMap: productFieldLabelMap,
  });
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
  const input = validateAdminInput(brandSchema, payload, {
    summary: "Verifica datele brandului:",
    fieldMap: brandFieldLabelMap,
  });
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
  const input = validateAdminInput(updateBrandSchema, payload, {
    summary: "Verifica datele brandului:",
    fieldMap: brandFieldLabelMap,
  });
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

export const hardDeleteBrandAction = async (payload: unknown) => {
  const input = parseOrThrow(brandIdSchema, payload);
  await mutationGuard.enforce({
    action: "hardDeleteBrand",
    payload: input,
    rateLimitKey: String(input.brandId),
  });
  const result = await hardDeleteBrand(input.brandId);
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
  const input = validateAdminInput(variantMetaSchema, payload, {
    summary: "Verifica datele variantei:",
    fieldMap: variantMetaFieldLabelMap,
  });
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
  const input = validateAdminInput(variantPriceSchema, payload, {
    summary: "Verifica datele pretului:",
    fieldMap: variantPriceFieldLabelMap,
  });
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
  const input = validateAdminInput(stockSchema, payload, {
    summary: "Verifica ajustarea de stoc:",
    fieldMap: stockFieldLabelMap,
  });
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
  const input = validateAdminInput(imageSchema, payload, {
    summary: "Verifica datele imaginii:",
    fieldMap: imageFieldLabelMap,
  });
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

const siblingVariantImagesSchema = z.object({
  variantId: z.coerce.number().int().positive("ID invalid."),
});

export const getSiblingVariantImagesAction = async (payload: unknown) => {
  const input = parseOrThrow(siblingVariantImagesSchema, payload);
  await assertAuthenticatedAdminUser();
  return getSiblingVariantImages(input.variantId);
};

export const saveVariantAttributeAction = async (payload: unknown) => {
  const input = validateAdminInput(attributeSchema, payload, {
    summary: "Verifica datele atributului:",
    fieldMap: variantAttributeFieldLabelMap,
  });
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
