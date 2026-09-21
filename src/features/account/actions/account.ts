"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { auth } from "@/lib/server/auth";
import {
  deleteAccount,
  deleteAccountAddress,
  saveAccountAddress,
  setDefaultAccountAddress,
  updateAccountProfile,
} from "@/features/account/server/account";

const accountMutationGuard = createPublicMutationGuard({
  scope: "account-actions",
  maxPayloadBytes: 16 * 1024,
  perClientMax: 20,
  globalMax: 200,
});

const ensureAuthenticatedUserId = async () => {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    throw new Error("Trebuie sa fii autentificat.");
  }

  return userId;
};

const revalidateAccountPath = () => {
  revalidatePath("/account");
};

const toSafeAccountMessage = (error: unknown, fallback: string) => {
  if (!(error instanceof Error)) {
    return fallback;
  }

  const message = error.message.trim();
  if (!message) {
    return fallback;
  }

  if (message === "Trebuie sa fii autentificat.") {
    return message;
  }

  if (message.startsWith("Failed query:")) {
    console.error({
      scope: "account-actions",
      event: "database_error",
      message,
    });
    return fallback;
  }

  return message;
};

export const updateAccountProfileAction = async (payload: { name: string }) => {
  try {
    await accountMutationGuard.run(
      {
        action: "updateAccountProfileAction",
        payload,
        rateLimitKey: "profile",
      },
      async () => {
        const userId = await ensureAuthenticatedUserId();
        await updateAccountProfile(userId, payload);
      },
    );
    revalidateAccountPath();
    return { success: true, message: "Profilul a fost actualizat." };
  } catch (error) {
    return {
      success: false,
      message: toSafeAccountMessage(error, "Nu am putut actualiza profilul."),
    };
  }
};

export const saveAccountAddressAction = async (payload: {
  id?: number;
  label?: string | null;
  numeDestinatar?: string | null;
  telefon?: string | null;
  oras: string;
  strada: string;
  regiune?: string | null;
  codPostal?: string | null;
  tara?: string | null;
  esteDefault?: boolean;
}) => {
  try {
    await accountMutationGuard.run(
      {
        action: "saveAccountAddressAction",
        payload,
        rateLimitKey: "address-save",
      },
      async () => {
        const userId = await ensureAuthenticatedUserId();
        await saveAccountAddress(userId, payload);
      },
    );
    revalidateAccountPath();
    return { success: true, message: "Adresa a fost salvata." };
  } catch (error) {
    return {
      success: false,
      message: toSafeAccountMessage(error, "Nu am putut salva adresa."),
    };
  }
};

export const deleteAccountAddressAction = async (payload: { addressId: number }) => {
  try {
    await accountMutationGuard.run(
      {
        action: "deleteAccountAddressAction",
        payload,
        rateLimitKey: "address-delete",
      },
      async () => {
        const userId = await ensureAuthenticatedUserId();
        await deleteAccountAddress(userId, payload);
      },
    );
    revalidateAccountPath();
    return { success: true, message: "Adresa a fost stearsa." };
  } catch (error) {
    return {
      success: false,
      message: toSafeAccountMessage(error, "Nu am putut sterge adresa."),
    };
  }
};

export const deleteAccountAction = async () => {
  try {
    await accountMutationGuard.run(
      {
        action: "deleteAccountAction",
        payload: {},
        rateLimitKey: "account-delete",
      },
      async () => {
        const userId = await ensureAuthenticatedUserId();
        await deleteAccount(userId);

        // Invalidate the server-side session so the browser can no longer
        // operate with the deleted account's credentials.
        try {
          await auth.api.signOut({ headers: await headers() });
        } catch {
          // Best-effort — the account data is already anonymized.
        }
      },
    );

    revalidatePath("/");
    revalidatePath("/account");
    revalidatePath("/cart");
    revalidatePath("/wishlist");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      message: toSafeAccountMessage(error, "Nu am putut sterge datele contului."),
    };
  }
};

export const setDefaultAccountAddressAction = async (payload: { addressId: number }) => {
  try {
    await accountMutationGuard.run(
      {
        action: "setDefaultAccountAddressAction",
        payload,
        rateLimitKey: "address-default",
      },
      async () => {
        const userId = await ensureAuthenticatedUserId();
        await setDefaultAccountAddress(userId, payload);
      },
    );
    revalidateAccountPath();
    return { success: true, message: "Adresa implicita a fost actualizata." };
  } catch (error) {
    return {
      success: false,
      message: toSafeAccountMessage(error, "Nu am putut actualiza adresa implicita."),
    };
  }
};
