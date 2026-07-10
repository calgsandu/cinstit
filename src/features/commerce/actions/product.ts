"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  getQuickCheckoutDialogData,
  startQuickCheckoutPayment,
} from "@/features/commerce/server/checkout";
import { addCartItem } from "@/features/commerce/server/cart";
import {
  addWishlistItem,
  removeWishlistItem,
} from "@/features/commerce/server/wishlist";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getEffectiveUserId } from "@/lib/server/user-context";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";

const productMutationGuard = createPublicMutationGuard({
  scope: "product-mutations",
  maxPayloadBytes: 8 * 1024,
  perClientMax: 40,
  globalMax: 300,
});

const quickCheckoutMutationGuard = createPublicMutationGuard({
  scope: "quick-checkout",
  maxPayloadBytes: 16 * 1024,
  perClientMax: 4,
  globalMax: 80,
});

const normalizeVariantId = (variantId: number) => {
  const normalized = Number(variantId);
  if (!Number.isInteger(normalized) || normalized <= 0) {
    throw new Error("Varianta invalida.");
  }
  return normalized;
};

const getIdempotencyKeyFromPayload = (payload: unknown) => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidate =
    "idempotencyKey" in payload && typeof payload.idempotencyKey === "string"
      ? payload.idempotencyKey.trim()
      : "";

  return candidate || null;
};

const getNormalizedPayloadEmail = (payload: unknown) => {
  if (!payload || typeof payload !== "object") {
    return "no-email";
  }

  const candidate =
    "email" in payload && typeof payload.email === "string"
      ? payload.email.trim().toLowerCase()
      : "";

  return candidate || "no-email";
};

export const addToCartAction = async (variantId: number, quantity = 1) => {
  const normalizedVariantId = normalizeVariantId(variantId);
  const normalizedQty = Math.max(1, Math.trunc(Number(quantity) || 1));
  const snapshot = await productMutationGuard.run(
    {
      action: "addToCartAction",
      payload: { variantId: normalizedVariantId, quantity: normalizedQty },
      rateLimitKey: `cart:${normalizedVariantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return addCartItem(userId, normalizedVariantId, normalizedQty);
    },
  );
  revalidatePath("/cart");

  return {
    ok: true,
    totalQuantity: snapshot.totalQuantity,
  };
};

export const addToWishlistAction = async (variantId: number) => {
  const normalizedVariantId = normalizeVariantId(variantId);
  const snapshot = await productMutationGuard.run(
    {
      action: "addToWishlistAction",
      payload: { variantId: normalizedVariantId },
      rateLimitKey: `wishlist:${normalizedVariantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return addWishlistItem(userId, normalizedVariantId);
    },
  );
  revalidatePath("/wishlist");

  return {
    ok: true,
    totalItems: snapshot.items.length,
  };
};

export const toggleWishlistAction = async (
  variantId: number,
  isWishlisted: boolean,
) => {
  const normalizedVariantId = normalizeVariantId(variantId);
  const snapshot = await productMutationGuard.run(
    {
      action: "toggleWishlistAction",
      payload: { variantId: normalizedVariantId, isWishlisted },
      rateLimitKey: `wishlist:${normalizedVariantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return isWishlisted
        ? removeWishlistItem(userId, normalizedVariantId)
        : addWishlistItem(userId, normalizedVariantId);
    },
  );

  revalidatePath("/wishlist");
  revalidatePath("/");

  return {
    ok: true,
    totalItems: snapshot.items.length,
    isWishlisted: snapshot.items.some(
      (item) => item.variantId === normalizedVariantId,
    ),
  };
};

export const getQuickCheckoutDialogDataAction = async () => {
  const [checkoutOwnerId, authUserId] = await Promise.all([
    getEffectiveUserId(),
    getAuthenticatedUserId(),
  ]);

  return getQuickCheckoutDialogData(checkoutOwnerId, authUserId);
};

export const startQuickCheckoutAction = async (payload: unknown) => {
  try {
    const checkoutOwnerId = await getEffectiveUserId();
    const result = await quickCheckoutMutationGuard.run(
      {
        action: "startQuickCheckoutAction",
        payload,
        rateLimitKey: `quick-checkout:${checkoutOwnerId}:${getNormalizedPayloadEmail(payload)}`,
        idempotencyKey: getIdempotencyKeyFromPayload(payload),
      },
      async () => {
        const authUserId = await getAuthenticatedUserId();

        return startQuickCheckoutPayment({
          checkoutOwnerId,
          authUserId,
          payload,
        });
      },
    );
    revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
    void purgeCloudflareStorefrontCache();

    return {
      ok: true as const,
      ...result,
    };
  } catch (error) {
    console.error({
      scope: "quick-checkout",
      event: "quick_checkout_failed",
      message: error instanceof Error ? error.message : String(error),
    });

    return {
      ok: false as const,
      message: "Nu am putut plasa comanda instant. Verifica datele si incearca din nou.",
    };
  }
};
