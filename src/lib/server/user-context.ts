import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getCartUserId, getOrCreateCartUserId } from "@/lib/server/cart-session";

export const getExistingEffectiveUserId = async () => {
  const authUserId = await getAuthenticatedUserId();
  if (authUserId) return authUserId;
  return getCartUserId();
};

export const getEffectiveUserId = async () => {
  const existingUserId = await getExistingEffectiveUserId();
  if (existingUserId) return existingUserId;
  return getOrCreateCartUserId();
};
