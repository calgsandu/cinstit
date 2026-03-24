"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setAdminUserBanned, setAdminUserRole } from "@/features/admin-users/server/admin-users";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { recordAdminAuditLog } from "@/lib/server/admin-audit";
import { getUserSecurityState } from "@/lib/server/user-security";

const usersPath = "/dashboard/utilizatori";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-users",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 64 * 1024,
  perClientMax: 20,
  globalMax: 80,
});
const logAction = mutationGuard.log;

const changeUserRoleSchema = z.object({
  userId: z.string().trim().min(1, "ID utilizator invalid."),
  role: z.enum(["admin", "user"]),
});

export const changeUserRoleAction = async (payload: {
  userId: string;
  role: "admin" | "user";
}) => {
  const input = changeUserRoleSchema.parse(payload);
  return mutationGuard.runIdempotent(
    {
      action: "changeUserRoleAction",
      payload: input,
      rateLimitKey: input.userId,
    },
    async () => {
      try {
        const adminUser = await assertAuthenticatedAdminUser();
        const before = await getUserSecurityState(input.userId);
        const result = await setAdminUserRole({
          userId: input.userId,
          role: input.role,
          updatedBy: adminUser.id,
        });

        await recordAdminAuditLog({
          actorUserId: adminUser.id,
          action: "user_role_changed",
          targetType: "user",
          targetId: input.userId,
          before: { role: before.role, banned: before.banned },
          after: { role: result.role, banned: before.banned },
        });

        revalidatePath(usersPath);
        revalidatePath(`${usersPath}/${encodeURIComponent(input.userId)}`);
        logAction("changeUserRole", "success", { userId: input.userId, role: input.role });

        return result;
      } catch (error) {
        logAction("changeUserRole", "error", {
          userId: input.userId,
          role: input.role,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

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
        const adminUser = await assertAuthenticatedAdminUser();
        const before = await getUserSecurityState(input.userId);
        const result = await setAdminUserBanned({
          ...input,
          updatedBy: adminUser.id,
        });

        await recordAdminAuditLog({
          actorUserId: adminUser.id,
          action: input.banned ? "user_banned" : "user_unbanned",
          targetType: "user",
          targetId: input.userId,
          before: {
            role: before.role,
            banned: before.banned,
          },
          after: {
            role: before.role,
            banned: result.banned,
          },
        });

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
