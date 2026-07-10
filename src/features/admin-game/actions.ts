"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import {
  createGameRule,
  expireGameReward,
  getGameAdminSnapshot,
  softDeleteGameRule,
  updateGameRule,
  updateGameSettings,
} from "@/features/admin-game/server/game-admin";
import { validateAdminInput } from "@/lib/admin/validation";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";

const gamePath = "/dashboard/joc";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-game",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 64 * 1024,
  perClientMax: 25,
  globalMax: 120,
});
const logAction = mutationGuard.log;

const gameRuleSchema = z
  .object({
    id: z.number().int().positive().optional(),
    scorMinim: z.number().int().min(1).max(100_000),
    tipPremiu: z.enum(["discount_procent", "discount_fix", "produs"]),
    aplicaPe: z.enum(["toate", "produse"]),
    valoare: z.number().positive().nullable(),
    variantIds: z.array(z.number().int().positive()).max(50),
    valabilitateZile: z.number().int().min(1).max(365),
    esteActiva: z.boolean(),
  })
  .refine(
    (value) =>
      value.tipPremiu === "produs"
        ? true
        : value.valoare !== null &&
          (value.tipPremiu !== "discount_procent" || value.valoare <= 90),
    {
      message:
        "Reducerea cere o valoare (procent maxim 90).",
    },
  )
  .refine(
    (value) =>
      // produs gratuit + reducere pe produse anume cer cel putin un produs ales
      value.aplicaPe === "produse" || value.tipPremiu !== "produs"
        ? value.aplicaPe !== "produse" || value.variantIds.length > 0
        : false,
    { message: "Alege cel puțin un produs pentru această regulă." },
  )
  .refine(
    (value) => value.tipPremiu !== "produs" || value.aplicaPe === "produse",
    { message: "Produsul gratuit trebuie să vizeze produse anume." },
  );

const idSchema = z.object({ id: z.number().int().positive() });

const gameSettingsSchema = z.object({
  jocActiv: z.boolean(),
  jocPremiiPeZi: z.number().int().min(1).max(20),
});

const getSnapshot = async () => {
  revalidatePath(gamePath);
  revalidatePath("/joc");
  revalidatePath("/");
  revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
  void purgeCloudflareStorefrontCache();
  return getGameAdminSnapshot();
};

export const saveGameRuleAction = async (payload: {
  id?: number;
  scorMinim: number;
  tipPremiu: "discount_procent" | "discount_fix" | "produs";
  aplicaPe: "toate" | "produse";
  valoare: number | null;
  variantIds: number[];
  valabilitateZile: number;
  esteActiva: boolean;
}) => {
  const input = validateAdminInput(gameRuleSchema, payload, {
    summary: "Verifică datele regulii:",
    fieldMap: {
      scorMinim: "Regulă > Scor minim",
      tipPremiu: "Regulă > Tip premiu",
      aplicaPe: "Regulă > Se aplică pe",
      valoare: "Regulă > Valoare",
      variantIds: "Regulă > Produse",
      valabilitateZile: "Regulă > Valabilitate (zile)",
      esteActiva: "Regulă > Activă",
    },
  });
  const action = input.id ? "updateGameRule" : "createGameRule";

  return mutationGuard.runIdempotent(
    {
      action: "saveGameRuleAction",
      payload: input,
      rateLimitKey: String(input.id ?? "new"),
    },
    async () => {
      try {
        const rulePayload = {
          scorMinim: input.scorMinim,
          tipPremiu: input.tipPremiu,
          aplicaPe: input.aplicaPe,
          valoare: input.tipPremiu === "produs" ? null : input.valoare,
          variantIds: input.aplicaPe === "produse" ? input.variantIds : [],
          valabilitateZile: input.valabilitateZile,
          esteActiva: input.esteActiva,
        };
        if (input.id) {
          await updateGameRule(input.id, rulePayload);
        } else {
          await createGameRule(rulePayload);
        }
        logAction(action, "success", {
          id: input.id ?? null,
          scorMinim: input.scorMinim,
        });
        return getSnapshot();
      } catch (error) {
        logAction(action, "error", {
          id: input.id ?? null,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const deleteGameRuleAction = async (payload: { id: number }) => {
  const input = validateAdminInput(idSchema, payload, {
    summary: "Regulă invalidă:",
    fieldMap: { id: "Regulă" },
  });
  return mutationGuard.runIdempotent(
    {
      action: "deleteGameRuleAction",
      payload: input,
      rateLimitKey: String(input.id),
    },
    async () => {
      try {
        await softDeleteGameRule(input.id);
        logAction("deleteGameRule", "success", input);
        return getSnapshot();
      } catch (error) {
        logAction("deleteGameRule", "error", {
          ...input,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const expireGameRewardAction = async (payload: { id: number }) => {
  const input = validateAdminInput(idSchema, payload, {
    summary: "Premiu invalid:",
    fieldMap: { id: "Premiu" },
  });
  return mutationGuard.runIdempotent(
    {
      action: "expireGameRewardAction",
      payload: input,
      rateLimitKey: String(input.id),
    },
    async () => {
      try {
        await expireGameReward(input.id);
        logAction("expireGameReward", "success", input);
        return getSnapshot();
      } catch (error) {
        logAction("expireGameReward", "error", {
          ...input,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const updateGameSettingsAction = async (payload: {
  jocActiv: boolean;
  jocPremiiPeZi: number;
}) => {
  const input = validateAdminInput(gameSettingsSchema, payload, {
    summary: "Verifică setările jocului:",
    fieldMap: {
      jocActiv: "Setări > Joc activ",
      jocPremiiPeZi: "Setări > Premii pe zi",
    },
  });
  return mutationGuard.runIdempotent(
    {
      action: "updateGameSettingsAction",
      payload: input,
      rateLimitKey: "settings",
    },
    async () => {
      try {
        await updateGameSettings(input);
        logAction("updateGameSettings", "success", input);
        return getSnapshot();
      } catch (error) {
        logAction("updateGameSettings", "error", {
          ...input,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};
