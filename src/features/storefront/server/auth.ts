import { revalidatePath } from "next/cache";
import { mergeGuestCommerceIntoAuthenticatedUser } from "@/features/commerce/server/guest-commerce-merge";
import {
  clearCartUserId,
  getExistingCartUserId,
} from "@/lib/server/cart-session";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { ensureUserSecurityState } from "@/lib/server/user-security";

type FinalizeAuthenticatedSessionResult =
  | {
      success: true;
      userId: string;
    }
  | {
      success: false;
      error: string;
    };

export const finalizeAuthenticatedSession = async (
  fallbackUserId?: string | null,
): Promise<FinalizeAuthenticatedSessionResult> => {
  const authenticatedUserId =
    (await getAuthenticatedUserId()) || fallbackUserId?.trim() || null;

  if (!authenticatedUserId) {
    return {
      success: false,
      error: "Sesiunea nu a fost creata.",
    };
  }

  await ensureUserSecurityState(
    authenticatedUserId,
    "finalize-authenticated-session",
  );

  const guestUserId = await getExistingCartUserId();
  if (guestUserId) {
    try {
      await mergeGuestCommerceIntoAuthenticatedUser(
        guestUserId,
        authenticatedUserId,
      );
      await clearCartUserId();
    } catch (error) {
      console.error(
        "[auth] Failed to merge guest commerce into the authenticated account.",
        error,
      );
    }
  }

  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/cart");
  revalidatePath("/wishlist");

  return {
    success: true,
    userId: authenticatedUserId,
  };
};
