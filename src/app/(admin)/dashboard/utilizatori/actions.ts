"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setAdminUserBanned } from "@/lib/services/admin-users";

const usersPath = "/dashboard/utilizatori";

const toggleUserBanSchema = z.object({
  userId: z.string().trim().min(1, "ID utilizator invalid."),
  banned: z.boolean(),
});

export const toggleUserBanAction = async (payload: {
  userId: string;
  banned: boolean;
}) => {
  const input = toggleUserBanSchema.parse(payload);
  const result = await setAdminUserBanned(input);

  revalidatePath(usersPath);
  revalidatePath(`${usersPath}/${encodeURIComponent(input.userId)}`);

  return result;
};
