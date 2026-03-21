"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setAdminUserBanned } from "@/features/admin-users/server/admin-users";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";

const usersPath = "/dashboard/utilizatori";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-users",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 64 * 1024,
  perClientMax: 20,
  globalMax: 80,
});
const logAction = mutationGuard.log;

const toggleUserBanSchema = z.object({
  userId: z.string().trim().min(1, "ID utilizator invalid."),
  banned: z.boolean(),
});

export const toggleUserBanAction = async (payload: {
  userId: string;
  banned: boolean;
}) => {
  const input = toggleUserBanSchema.parse(payload);
  return mutationGuard.runIdempotent(
    {
      action: "toggleUserBanAction",
      payload: input,
      rateLimitKey: input.userId,
    },
    async () => {
      try {
        const result = await setAdminUserBanned(input);

        revalidatePath(usersPath);
        revalidatePath(`${usersPath}/${encodeURIComponent(input.userId)}`);
        logAction("toggleUserBan", "success", {
          userId: input.userId,
          banned: input.banned,
        });

        return result;
      } catch (error) {
        logAction("toggleUserBan", "error", {
          userId: input.userId,
          banned: input.banned,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};
