import { auth } from "@/lib/server/neon-auth";

export const getAuthenticatedUserId = async (): Promise<string | null> => {
  try {
    const { data: session } = await auth.getSession();
    return session?.user?.id?.trim() || null;
  } catch {
    return null;
  }
};
