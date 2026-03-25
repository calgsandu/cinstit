import { and, asc, desc, eq, lte, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { campaniiHero, setariStorefront } from "@/lib/db/schema";
import { toIso } from "@/lib/utils/normalizers";
import type { HeroCampaign, HeroCampaignStatus } from "@/features/admin-campaigns/types";

type HeroCampaignPayload = {
  name: string;
  href?: string;
  desktopImageUrl?: string;
  mobileImageUrl?: string;
  startsAt: string;
  endsAt: string;
  sortOrder: number;
  isEnabled: boolean;
  createdBy?: string | null;
};

const normalizeOptional = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const getStatus = (
  campaign: Pick<HeroCampaign, "startsAt" | "endsAt" | "isEnabled">,
  now = new Date(),
): HeroCampaignStatus => {
  if (!campaign.isEnabled) {
    return "dezactivata";
  }

  const startsAt = new Date(campaign.startsAt).getTime();
  const endsAt = new Date(campaign.endsAt).getTime();
  const nowTime = now.getTime();

  if (startsAt > nowTime) {
    return "programata";
  }

  if (endsAt < nowTime) {
    return "expirata";
  }

  return "activa";
};

const mapCampaign = (
  row: typeof campaniiHero.$inferSelect,
  now = new Date(),
): HeroCampaign => ({
  id: String(row.id),
  name: row.name,
  href: row.href ?? null,
  desktopImageUrl: row.desktopImageUrl ?? null,
  mobileImageUrl: row.mobileImageUrl ?? null,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  sortOrder: row.sortOrder ?? 0,
  isEnabled: row.isEnabled ?? true,
  createdAt: row.createdAt ?? null,
  updatedAt: row.updatedAt ?? null,
  createdBy: row.createdBy ?? null,
  status: getStatus(
    {
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      isEnabled: row.isEnabled ?? true,
    },
    now,
  ),
});

export async function getAdminHeroCampaignsPageData(): Promise<HeroCampaign[]> {
  const rows = await db
    .select()
    .from(campaniiHero)
    .orderBy(asc(campaniiHero.sortOrder), desc(campaniiHero.startsAt), desc(campaniiHero.id));

  const now = new Date();
  return rows.map((row) => mapCampaign(row, now));
}

export async function getActiveHeroCampaigns(): Promise<HeroCampaign[]> {
  const now = new Date();
  const rows = await db
    .select()
    .from(campaniiHero)
    .where(
      and(
        eq(campaniiHero.isEnabled, true),
        lte(campaniiHero.startsAt, sql`now()`),
        gte(campaniiHero.endsAt, sql`now()`),
      ),
    )
    .orderBy(asc(campaniiHero.sortOrder), desc(campaniiHero.startsAt), desc(campaniiHero.id));

  return rows.map((row) => mapCampaign(row, now));
}

export async function getHeroCampaignById(id: string | number): Promise<HeroCampaign | null> {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const [row] = await db
    .select()
    .from(campaniiHero)
    .where(eq(campaniiHero.id, numericId))
    .limit(1);

  if (!row) return null;
  return mapCampaign(row, new Date());
}

export async function createHeroCampaign(input: HeroCampaignPayload) {
  const payload = {
    name: input.name.trim(),
    href: normalizeOptional(input.href),
    desktopImageUrl: normalizeOptional(input.desktopImageUrl),
    mobileImageUrl: normalizeOptional(input.mobileImageUrl),
    startsAt: toIso(input.startsAt),
    endsAt: toIso(input.endsAt),
    sortOrder: input.sortOrder,
    isEnabled: input.isEnabled,
    createdBy: normalizeOptional(input.createdBy),
  };

  await db.insert(campaniiHero).values(payload);
}

export async function updateHeroCampaign(
  id: number,
  input: Omit<HeroCampaignPayload, "createdBy">,
) {
  const payload = {
    name: input.name.trim(),
    href: normalizeOptional(input.href),
    desktopImageUrl: normalizeOptional(input.desktopImageUrl),
    mobileImageUrl: normalizeOptional(input.mobileImageUrl),
    startsAt: toIso(input.startsAt),
    endsAt: toIso(input.endsAt),
    sortOrder: input.sortOrder,
    isEnabled: input.isEnabled,
    updatedAt: sql`now()`,
  };

  await db.update(campaniiHero).set(payload).where(eq(campaniiHero.id, id));
}

export async function toggleHeroCampaign(id: number, isEnabled: boolean) {
  await db
    .update(campaniiHero)
    .set({
      isEnabled,
      updatedAt: sql`now()`,
    })
    .where(eq(campaniiHero.id, id));
}

export async function deleteHeroCampaign(id: number) {
  await db.delete(campaniiHero).where(eq(campaniiHero.id, id));
}

export async function getStorefrontSettings(): Promise<{ showDefaultHero: boolean }> {
  try {
    const [row] = await db.select().from(setariStorefront).limit(1);
    return { showDefaultHero: row?.showDefaultHero ?? true };
  } catch {
    return { showDefaultHero: true };
  }
}

export async function setShowDefaultHero(value: boolean) {
  try {
    await db
      .insert(setariStorefront)
      .values({ id: 1, showDefaultHero: value, updatedAt: sql`now()` })
      .onConflictDoUpdate({
        target: setariStorefront.id,
        set: { showDefaultHero: value, updatedAt: sql`now()` },
      });
  } catch {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "setari_storefront" (
        "id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
        "show_default_hero" boolean NOT NULL DEFAULT true,
        "updated_at" timestamp with time zone DEFAULT now(),
        CONSTRAINT "setari_storefront_singleton" CHECK ("id" = 1)
      )
    `);
    await db
      .insert(setariStorefront)
      .values({ id: 1, showDefaultHero: value, updatedAt: sql`now()` })
      .onConflictDoUpdate({
        target: setariStorefront.id,
        set: { showDefaultHero: value, updatedAt: sql`now()` },
      });
  }
}
