"use server";

import { revalidatePath } from "next/cache";
import { mergeGuestCommerceIntoAuthenticatedUser } from "@/features/commerce/server/guest-commerce-merge";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import {
  clearCartUserId,
  getExistingCartUserId,
} from "@/lib/server/cart-session";
import { ensureUserSecurityState } from "@/lib/server/user-security";

const guestCommerceMutationGuard = createPublicMutationGuard({
  scope: "guest-commerce-merge",
  maxPayloadBytes: 2 * 1024,
  perClientMax: 5,
  globalMax: 100,
});

export const mergeGuestCommerceAction = async () => {
  return guestCommerceMutationGuard.run(
    {
      action: "mergeGuestCommerceAction",
      rateLimitKey: "merge",
    },
    async () => {
      const [authUserId, guestUserId] = await Promise.all([
        getAuthenticatedUserId(),
        getExistingCartUserId(),
      ]);

      if (!authUserId) {
        return { merged: false };
      }

      await ensureUserSecurityState(authUserId, "post-auth-guest-merge");

      if (!guestUserId) {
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
    },
  );
};
