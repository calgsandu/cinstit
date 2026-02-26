"use server";

import { revalidatePath } from "next/cache";
import {
  clearWishlist,
  getWishlistSnapshot,
  removeWishlistItem,
  type WishlistSnapshot,
} from "@/lib/services/wishlist";
import { getOrCreateCartUserId } from "@/lib/server/cart-session";

export const getWishlistAction = async (): Promise<WishlistSnapshot> => {
  const userId = await getOrCreateCartUserId();
  return getWishlistSnapshot(userId);
};

export const removeWishlistItemAction = async (
  variantId: number,
): Promise<WishlistSnapshot> => {
  const userId = await getOrCreateCartUserId();
  const snapshot = await removeWishlistItem(userId, variantId);
  revalidatePath("/wishlist");
  return snapshot;
};

export const clearWishlistAction = async (): Promise<WishlistSnapshot> => {
  const userId = await getOrCreateCartUserId();
  const snapshot = await clearWishlist(userId);
  revalidatePath("/wishlist");
  return snapshot;
};
