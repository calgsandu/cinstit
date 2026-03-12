"use server";

import { revalidatePath } from "next/cache";
import {
  getQuickCheckoutDialogData,
  startQuickCheckoutPayment,
} from "@/features/commerce/server/checkout";
import { addCartItem } from "@/features/commerce/server/cart";
import {
  addWishlistItem,
  removeWishlistItem,
} from "@/features/commerce/server/wishlist";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getEffectiveUserId } from "@/lib/server/user-context";

const normalizeVariantId = (variantId: number) => {
  const normalized = Number(variantId);
  if (!Number.isInteger(normalized) || normalized <= 0) {
    throw new Error("Varianta invalida.");
  }
  return normalized;
};

export const addToCartAction = async (variantId: number, quantity = 1) => {
  const normalizedVariantId = normalizeVariantId(variantId);
  const normalizedQty = Math.max(1, Math.trunc(Number(quantity) || 1));
  const userId = await getEffectiveUserId();

  const snapshot = await addCartItem(userId, normalizedVariantId, normalizedQty);
  revalidatePath("/cart");

  return {
    ok: true,
    totalQuantity: snapshot.totalQuantity,
  };
};

export const addToWishlistAction = async (variantId: number) => {
  const normalizedVariantId = normalizeVariantId(variantId);
  const userId = await getEffectiveUserId();

  const snapshot = await addWishlistItem(userId, normalizedVariantId);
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
  const userId = await getEffectiveUserId();

  const snapshot = isWishlisted
    ? await removeWishlistItem(userId, normalizedVariantId)
    : await addWishlistItem(userId, normalizedVariantId);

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
  const [checkoutOwnerId, authUserId] = await Promise.all([
    getEffectiveUserId(),
    getAuthenticatedUserId(),
  ]);

  return startQuickCheckoutPayment({
    checkoutOwnerId,
    authUserId,
    payload,
  });
};
