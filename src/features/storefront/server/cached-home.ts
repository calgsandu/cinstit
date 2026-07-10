import { unstable_cache } from "next/cache";
import {
  getAdminHeroCampaignsPageData,
  getStorefrontSettings,
} from "@/features/admin-campaigns/server";
import { getLeaderboard } from "@/features/game/server";
import { db } from "@/lib/db";
import { setariStorefront } from "@/lib/db/schema";
import {
  STOREFRONT_HOME_CACHE_TAG,
  STOREFRONT_LEADERBOARD_CACHE_TAG,
} from "./cache-tags";

// The homepage renders dynamically because the root layout reads headers() for
// the CSP nonce, so ISR is bypassed and crawler hits can re-run these shared
// reads against Neon. Cache definitions rather than the time-dependent active
// campaign subset so scheduled start/end transitions stay correct without a DB
// refresh.

const getHeroSourceCached = unstable_cache(
  async () => {
    const [campaigns, settings] = await Promise.all([
      getAdminHeroCampaignsPageData(),
      getStorefrontSettings(),
    ]);
    return { campaigns, settings };
  },
  ["storefront-hero-source"],
  { tags: [STOREFRONT_HOME_CACHE_TAG] },
);

export const getHeroBundleCached = async () => {
  const source = await getHeroSourceCached();
  const now = Date.now();

  return {
    settings: source.settings,
    campaigns: source.campaigns.filter(
      (campaign) =>
        campaign.isEnabled &&
        new Date(campaign.startsAt).getTime() <= now &&
        now <= new Date(campaign.endsAt).getTime(),
    ),
  };
};

export const getJocActivCached = unstable_cache(
  async () => {
    const [row] = await db
      .select({ jocActiv: setariStorefront.jocActiv })
      .from(setariStorefront)
      .limit(1);
    return row?.jocActiv ?? false;
  },
  ["storefront-joc-activ"],
  { tags: [STOREFRONT_HOME_CACHE_TAG] },
);

export const getLeaderboardCached = (limit = 5) =>
  unstable_cache(() => getLeaderboard(limit), ["storefront-leaderboard", String(limit)], {
    tags: [STOREFRONT_LEADERBOARD_CACHE_TAG],
  })();
