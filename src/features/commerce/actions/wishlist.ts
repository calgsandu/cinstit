"use server";

import { revalidatePath } from "next/cache";
import {
  clearWishlist,
  getWishlistSnapshot,
  removeWishlistItem,
  type WishlistSnapshot,
} from "@/features/commerce/server/wishlist";
import { getEffectiveUserId } from "@/lib/server/user-context";

export const getWishlistAction = async (): Promise<WishlistSnapshot> => {
  const userId = await getEffectiveUserId();
  return getWishlistSnapshot(userId);
};

export const removeWishlistItemAction = async (
  variantId: number,
): Promise<WishlistSnapshot> => {
  const userId = await getEffectiveUserId();
  const snapshot = await removeWishlistItem(userId, variantId);
  revalidatePath("/wishlist");
  return snapshot;
};

export const clearWishlistAction = async (): Promise<WishlistSnapshot> => {
  const userId = await getEffectiveUserId();
  const snapshot = await clearWishlist(userId);
  revalidatePath("/wishlist");
  return snapshot;
};
