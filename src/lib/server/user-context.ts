import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import {
  getExistingCartUserId,
  getOrCreateCartUserId,
} from "@/lib/server/cart-session";

export const getExistingEffectiveUserId = async () => {
  const authUserId = await getAuthenticatedUserId();
  if (authUserId) return authUserId;
  return getExistingCartUserId();
};

export const getEffectiveUserId = async () => {
  const existingUserId = await getExistingEffectiveUserId();
  if (existingUserId) return existingUserId;
  return getOrCreateCartUserId();
};
