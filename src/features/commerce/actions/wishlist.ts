"use server";

import { revalidatePath } from "next/cache";
import {
  clearWishlist,
  getWishlistSnapshot,
  removeWishlistItem,
  type WishlistSnapshot,
} from "@/features/commerce/server/wishlist";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { getEffectiveUserId } from "@/lib/server/user-context";

const wishlistMutationGuard = createPublicMutationGuard({
  scope: "wishlist-mutations",
  maxPayloadBytes: 4 * 1024,
  perClientMax: 40,
  globalMax: 300,
});

export const getWishlistAction = async (): Promise<WishlistSnapshot> => {
  const userId = await getEffectiveUserId();
  return getWishlistSnapshot(userId);
};

export const removeWishlistItemAction = async (
  variantId: number,
): Promise<WishlistSnapshot> => {
  const snapshot = await wishlistMutationGuard.run(
    {
      action: "removeWishlistItemAction",
      payload: { variantId },
      rateLimitKey: `variant:${variantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return removeWishlistItem(userId, variantId);
    },
  );
  revalidatePath("/wishlist");
  return snapshot;
};

export const clearWishlistAction = async (): Promise<WishlistSnapshot> => {
  const snapshot = await wishlistMutationGuard.run(
    {
      action: "clearWishlistAction",
      rateLimitKey: "clear",
    },
    async () => {
      const userId = await getEffectiveUserId();
      return clearWishlist(userId);
    },
  );
  revalidatePath("/wishlist");
  return snapshot;
};
