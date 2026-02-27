import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getOrCreateCartUserId } from "@/lib/server/cart-session";

export const getEffectiveUserId = async () => {
  const authUserId = await getAuthenticatedUserId();
  if (authUserId) return authUserId;
  return getOrCreateCartUserId();
};
