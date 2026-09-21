"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { auth } from "@/lib/server/auth";

const signOutMutationGuard = createPublicMutationGuard({
  scope: "sign-out",
  maxPayloadBytes: 1024,
  perClientMax: 10,
  globalMax: 200,
});

export const signOutAction = async () => {
  return signOutMutationGuard.run(
    {
      action: "signOutAction",
      rateLimitKey: "sign-out",
    },
    async () => {
      try {
        await auth.api.signOut({ headers: await headers() });
      } finally {
        revalidatePath("/");
        revalidatePath("/account");
        revalidatePath("/cart");
        revalidatePath("/wishlist");
      }

      return { success: true };
    },
  );
};
