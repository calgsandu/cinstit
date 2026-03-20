"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/server/neon-auth";

export const signOutAction = async () => {
  try {
    await auth.signOut();
  } finally {
    revalidatePath("/");
    revalidatePath("/account");
    revalidatePath("/cart");
    revalidatePath("/wishlist");
  }

  return { success: true };
};
