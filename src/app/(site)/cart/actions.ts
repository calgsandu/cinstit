"use server";

import { revalidatePath } from "next/cache";
import {
  clearCart,
  getCartSnapshot,
  removeCartItem,
  setCartItemQuantity,
  type CartSnapshot,
} from "@/lib/services/cart";
import { getOrCreateCartUserId } from "@/lib/server/cart-session";

export const getCartAction = async (): Promise<CartSnapshot> => {
  const userId = await getOrCreateCartUserId();
  return getCartSnapshot(userId);
};

export const setCartItemQuantityAction = async (
  variantId: number,
  quantity: number,
): Promise<CartSnapshot> => {
  const userId = await getOrCreateCartUserId();
  const snapshot = await setCartItemQuantity(userId, variantId, quantity);
  revalidatePath("/cart");
  return snapshot;
};

export const removeCartItemAction = async (variantId: number): Promise<CartSnapshot> => {
  const userId = await getOrCreateCartUserId();
  const snapshot = await removeCartItem(userId, variantId);
  revalidatePath("/cart");
  return snapshot;
};

export const clearCartAction = async (): Promise<CartSnapshot> => {
  const userId = await getOrCreateCartUserId();
  const snapshot = await clearCart(userId);
  revalidatePath("/cart");
  return snapshot;
};
