"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/server/neon-auth";
import {
  clearAuthSession,
  getAuthenticatedUserId,
  setAuthSession,
} from "@/lib/server/auth-session";
import {
  clearCartUserId,
  getExistingCartUserId,
} from "@/lib/server/cart-session";
import { mergeGuestCommerceIntoAuthenticatedUser } from "@/features/commerce/server/guest-commerce-merge";

const getCallbackUrl = async () => {
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get("x-forwarded-host");
  const host = forwardedHost || requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ||
    (process.env.NODE_ENV === "production" ? "https" : "http");

  if (!host) return "/account";
  return `${protocol}://${host}/account`;
};

const finalizeAuth = async (fallbackUserId?: string | null) => {
  const authenticatedUserId =
    (await getAuthenticatedUserId()) || fallbackUserId?.trim() || null;

  if (authenticatedUserId) {
    await setAuthSession(authenticatedUserId);
  }

  const guestUserId = await getExistingCartUserId();
  if (authenticatedUserId && guestUserId) {
    const merged = await mergeGuestCommerceIntoAuthenticatedUser(
      guestUserId,
      authenticatedUserId,
    );
    if (merged) {
      await clearCartUserId();
    }
  }

  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/cart");
  revalidatePath("/wishlist");
};

export const finalizeAuthenticatedSessionAction = async () => {
  const callbackURL = await getCallbackUrl();
  const authUserId = await getAuthenticatedUserId();

  if (!authUserId) {
    return {
      success: false,
      error: "Sesiunea nu a fost creata.",
      callbackURL,
    };
  }

  await finalizeAuth(authUserId);

  return {
    success: true,
    redirectTo: "/account",
    callbackURL,
  };
};

export const signOutAction = async () => {
  try {
    await auth.signOut();
  } finally {
    await clearAuthSession();
    revalidatePath("/");
    revalidatePath("/account");
    revalidatePath("/cart");
    revalidatePath("/wishlist");
  }

  return { success: true };
};
