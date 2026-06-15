"use server";

import { revalidatePath } from "next/cache";
import {
  addCartItem,
  clearCart,
  getCartSnapshot,
  removeCartItem,
  setCartSelectedReward,
  setCartItemQuantity,
  type CartSnapshot,
} from "@/features/commerce/server/cart";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { getEffectiveUserId } from "@/lib/server/user-context";

const cartMutationGuard = createPublicMutationGuard({
  scope: "cart-mutations",
  maxPayloadBytes: 4 * 1024,
  perClientMax: 50,
  globalMax: 400,
});

export const getCartAction = async (): Promise<CartSnapshot> => {
  const userId = await getEffectiveUserId();
  return getCartSnapshot(userId);
};

export const addCartItemAction = async (
  variantId: number,
  quantity = 1,
): Promise<CartSnapshot> => {
  const snapshot = await cartMutationGuard.run(
    {
      action: "addCartItemAction",
      payload: { variantId, quantity },
      rateLimitKey: `variant:${variantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return addCartItem(userId, variantId, quantity);
    },
  );
  revalidatePath("/cart");
  return snapshot;
};

export const setCartItemQuantityAction = async (
  variantId: number,
  quantity: number,
): Promise<CartSnapshot> => {
  const snapshot = await cartMutationGuard.run(
    {
      action: "setCartItemQuantityAction",
      payload: { variantId, quantity },
      rateLimitKey: `variant:${variantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return setCartItemQuantity(userId, variantId, quantity);
    },
  );
  revalidatePath("/cart");
  return snapshot;
};

export const removeCartItemAction = async (variantId: number): Promise<CartSnapshot> => {
  const snapshot = await cartMutationGuard.run(
    {
      action: "removeCartItemAction",
      payload: { variantId },
      rateLimitKey: `variant:${variantId}`,
    },
    async () => {
      const userId = await getEffectiveUserId();
      return removeCartItem(userId, variantId);
    },
  );
  revalidatePath("/cart");
  return snapshot;
};

export const clearCartAction = async (): Promise<CartSnapshot> => {
  const snapshot = await cartMutationGuard.run(
    {
      action: "clearCartAction",
      rateLimitKey: "clear",
    },
    async () => {
      const userId = await getEffectiveUserId();
      return clearCart(userId);
    },
  );
  revalidatePath("/cart");
  return snapshot;
};

export const setCartSelectedRewardAction = async (
  rewardCode?: string | null,
): Promise<CartSnapshot> => {
  const snapshot = await cartMutationGuard.run(
    {
      action: "setCartSelectedRewardAction",
      payload: { rewardCode },
      rateLimitKey: "reward",
    },
    async () => {
      const userId = await getEffectiveUserId();
      return setCartSelectedReward(userId, rewardCode);
    },
  );
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return snapshot;
};
