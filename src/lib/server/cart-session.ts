import { randomUUID } from "crypto";
import { cookies } from "next/headers";

const CART_USER_COOKIE = "cart_user_id";

export const getExistingCartUserId = async () => {
  const cookieStore = await cookies();
  return cookieStore.get(CART_USER_COOKIE)?.value?.trim() || null;
};

export const getOrCreateCartUserId = async () => {
  const cookieStore = await cookies();
  const existing = await getExistingCartUserId();

  if (existing) {
    return existing;
  }

  const generated = `guest_${randomUUID()}`;
  cookieStore.set(CART_USER_COOKIE, generated, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });

  return generated;
};

export const clearCartUserId = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(CART_USER_COOKIE);
};
