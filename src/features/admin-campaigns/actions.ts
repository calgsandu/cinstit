"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  deleteHeroCampaign,
  createHeroCampaign,
  getAdminHeroCampaignsPageData,
  toggleHeroCampaign,
  updateHeroCampaign,
  setShowDefaultHero,
} from "@/features/admin-campaigns/server/hero-campaigns";
import {
  heroCampaignSaveSchema,
  heroCampaignToggleSchema,
  idActionSchema,
  parseOrThrow,
} from "@/lib/validations/admin-actions";
import { validateAdminInput } from "@/lib/admin/validation";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";

const campaignsPath = "/dashboard/campanii";
const homepagePath = "/";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-hero-campaigns",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 512 * 1024,
  perClientMax: 25,
  globalMax: 120,
});
const logAction = mutationGuard.log;

const revalidateHeroCampaigns = () => {
  revalidatePath(campaignsPath);
  revalidatePath(homepagePath);
  revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
  void purgeCloudflareStorefrontCache();
};

const getCampaignsSnapshot = async () => {
  revalidateHeroCampaigns();
  return getAdminHeroCampaignsPageData();
};

export const saveHeroCampaignAction = async (payload: {
  id?: string;
  name: string;
  href?: string;
  desktopImageUrl?: string;
  mobileImageUrl?: string;
  startsAt: string;
  endsAt: string;
  sortOrder: number;
  isEnabled: boolean;
}) => {
  const input = validateAdminInput(heroCampaignSaveSchema, payload, {
    summary: "Verifica datele campaniei:",
    fieldMap: {
      id: "Campanie",
      name: "Campanie > Nume",
      href: "Campanie > Link destinatie",
      desktopImageUrl: "Campanie > Imagine desktop",
      mobileImageUrl: "Campanie > Imagine mobil",
      startsAt: "Campanie > Data start",
      endsAt: "Campanie > Data sfarsit",
      sortOrder: "Campanie > Ordine afisare",
      isEnabled: "Campanie > Activa",
    },
  });
  const action = input.id ? "updateHeroCampaign" : "createHeroCampaign";

  return mutationGuard.runIdempotent(
    {
      action: "saveHeroCampaignAction",
      payload: input,
      rateLimitKey: String(input.id ?? "new"),
    },
    async () => {
      try {
        if (input.id) {
          await updateHeroCampaign(input.id, {
            name: input.name,
            href: input.href,
            desktopImageUrl: input.desktopImageUrl,
            mobileImageUrl: input.mobileImageUrl,
            startsAt: input.startsAt,
            endsAt: input.endsAt,
            sortOrder: input.sortOrder,
            isEnabled: input.isEnabled,
          });
        } else {
          const adminUser = await assertAuthenticatedAdminUser();
          await createHeroCampaign({
            name: input.name,
            href: input.href,
            desktopImageUrl: input.desktopImageUrl,
            mobileImageUrl: input.mobileImageUrl,
            startsAt: input.startsAt,
            endsAt: input.endsAt,
            sortOrder: input.sortOrder,
            isEnabled: input.isEnabled,
            createdBy: adminUser.id,
          });
        }

        logAction(action, "success", { id: input.id ?? null, name: input.name });
        return getCampaignsSnapshot();
      } catch (error) {
        logAction(action, "error", {
          id: input.id ?? null,
          name: input.name,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const toggleHeroCampaignAction = async (payload: {
  id: string;
  isEnabled: boolean;
}) => {
  const input = parseOrThrow(heroCampaignToggleSchema, payload);
  return mutationGuard.runIdempotent(
    {
      action: "toggleHeroCampaignAction",
      payload: input,
      rateLimitKey: String(input.id),
    },
    async () => {
      try {
        await toggleHeroCampaign(input.id, input.isEnabled);
        logAction("toggleHeroCampaign", "success", input);
        return getCampaignsSnapshot();
      } catch (error) {
        logAction("toggleHeroCampaign", "error", {
          ...input,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const setShowDefaultHeroAction = async (value: boolean) => {
  return mutationGuard.runIdempotent(
    {
      action: "setShowDefaultHeroAction",
      payload: { value },
      rateLimitKey: "show-default-hero",
    },
    async () => {
      await setShowDefaultHero(value);
      revalidateHeroCampaigns();
      logAction("setShowDefaultHero", "success", { value });
    },
  );
};

export const deleteHeroCampaignAction = async (rawId: string) => {
  const id = parseOrThrow(idActionSchema, rawId);
  return mutationGuard.runIdempotent(
    {
      action: "deleteHeroCampaignAction",
      payload: { id },
      rateLimitKey: String(id),
    },
    async () => {
      try {
        await deleteHeroCampaign(id);
        logAction("deleteHeroCampaign", "success", { id });
        return getCampaignsSnapshot();
      } catch (error) {
        logAction("deleteHeroCampaign", "error", {
          id,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};
