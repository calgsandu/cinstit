"use server";

import { revalidatePath } from "next/cache";
import { addCartItem } from "@/lib/services/cart";
import { addWishlistItem } from "@/lib/services/wishlist";
import { getOrCreateCartUserId } from "@/lib/server/cart-session";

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
  const userId = await getOrCreateCartUserId();

  const snapshot = await addCartItem(userId, normalizedVariantId, normalizedQty);
  revalidatePath("/cart");

  return {
    ok: true,
    totalQuantity: snapshot.totalQuantity,
  };
};

export const addToWishlistAction = async (variantId: number) => {
  const normalizedVariantId = normalizeVariantId(variantId);
  const userId = await getOrCreateCartUserId();

  const snapshot = await addWishlistItem(userId, normalizedVariantId);
  revalidatePath("/wishlist");

  return {
    ok: true,
    totalItems: snapshot.items.length,
  };
};
