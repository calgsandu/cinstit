import { redirect } from "next/navigation";
import { getNeonUserById } from "@/lib/services/neon-auth-users";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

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

export const requireAuthenticatedAdminUser = async () => {
  const user = await getAuthenticatedAdminUser();
  if (!user) {
    redirect("/");
  }

  return user;
};
