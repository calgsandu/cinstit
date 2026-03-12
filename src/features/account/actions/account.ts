"use server";

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import {
  deleteAccountAddress,
  saveAccountAddress,
  setDefaultAccountAddress,
  updateAccountProfile,
} from "@/features/account/server/account";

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

export const updateAccountProfileAction = async (payload: { name: string }) => {
  try {
    const userId = await ensureAuthenticatedUserId();
    await updateAccountProfile(userId, payload);
    revalidateAccountPath();
    return { success: true, message: "Profilul a fost actualizat." };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Nu am putut actualiza profilul.",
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
    const userId = await ensureAuthenticatedUserId();
    await saveAccountAddress(userId, payload);
    revalidateAccountPath();
    return { success: true, message: "Adresa a fost salvata." };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Nu am putut salva adresa.",
    };
  }
};

export const deleteAccountAddressAction = async (payload: { addressId: number }) => {
  try {
    const userId = await ensureAuthenticatedUserId();
    await deleteAccountAddress(userId, payload);
    revalidateAccountPath();
    return { success: true, message: "Adresa a fost stearsa." };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Nu am putut sterge adresa.",
    };
  }
};

export const setDefaultAccountAddressAction = async (payload: { addressId: number }) => {
  try {
    const userId = await ensureAuthenticatedUserId();
    await setDefaultAccountAddress(userId, payload);
    revalidateAccountPath();
    return { success: true, message: "Adresa implicita a fost actualizata." };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Nu am putut actualiza adresa implicita.",
    };
  }
};
