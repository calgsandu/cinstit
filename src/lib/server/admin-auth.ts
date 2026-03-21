import { redirect } from "next/navigation";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

const ADMIN_AUTHORIZATION_ERROR_MESSAGE = "Autentificare de administrator necesara.";

export class AdminAuthorizationError extends Error {
  constructor(message = ADMIN_AUTHORIZATION_ERROR_MESSAGE) {
    super(message);
    this.name = "AdminAuthorizationError";
  }
}

export const getAuthenticatedAdminUser = async () => {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return null;
  }

  const user = await getNeonUserById(userId);
  if (!user || user.banned || user.role !== "admin") {
    return null;
  }

  return user;
};

export const assertAuthenticatedAdminUser = async () => {
  const user = await getAuthenticatedAdminUser();
  if (!user) {
    throw new AdminAuthorizationError();
  }

  return user;
};

export const isAdminAuthorizationError = (
  error: unknown,
): error is AdminAuthorizationError => error instanceof AdminAuthorizationError;

export const requireAuthenticatedAdminUser = async () => {
  const user = await getAuthenticatedAdminUser();
  if (!user) {
    redirect("/");
  }

  return user;
};
