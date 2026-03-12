"use server";

import { revalidatePath } from "next/cache";
import { mergeGuestCommerceIntoAuthenticatedUser } from "@/features/commerce/server/guest-commerce-merge";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import {
  clearCartUserId,
  getExistingCartUserId,
} from "@/lib/server/cart-session";

export const mergeGuestCommerceAction = async () => {
  const [authUserId, guestUserId] = await Promise.all([
    getAuthenticatedUserId(),
    getExistingCartUserId(),
  ]);

  if (!authUserId || !guestUserId) {
    return { merged: false };
  }

  const merged = await mergeGuestCommerceIntoAuthenticatedUser(
    guestUserId,
    authUserId,
  );

  await clearCartUserId();

  if (merged) {
    revalidatePath("/");
    revalidatePath("/cart");
    revalidatePath("/wishlist");
  }

  return { merged };
};
