import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";

const readSource = (relativePath: string) =>
  fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");

test("public cache tags are focused and dependency-free", () => {
  const source = readSource("src/features/storefront/server/cache-tags.ts");

  assert.match(
    source,
    /export const CATALOG_NAV_CACHE_TAG = "catalog-navigation"/,
  );
  assert.match(
    source,
    /export const STOREFRONT_HOME_CACHE_TAG = "storefront-home"/,
  );
  assert.match(
    source,
    /export const STOREFRONT_LEADERBOARD_CACHE_TAG = "storefront-leaderboard"/,
  );
  assert.doesNotMatch(source, /^import\s/m);
});

test("navbar category data uses a tag-only cross-request cache", () => {
  const source = readSource("src/features/catalog/server/categories.ts");

  assert.match(source, /import\s+\{\s*unstable_cache\s*\}\s+from "next\/cache"/);
  assert.match(source, /export const getCategoriesNavData = unstable_cache\(/);
  assert.match(source, /"catalog-categories-nav"/);
  assert.match(source, /tags:\s*\[CATALOG_NAV_CACHE_TAG\]/);
  assert.doesNotMatch(source, /revalidate:\s*\d+/);
});

test("homepage top products use a shared tag-only cache", () => {
  const source = readSource("src/features/catalog/components/ProductsTop.tsx");
  const cacheStart = source.indexOf("const getTopProductsCached");
  const componentStart = source.indexOf("export default async function ProductsTop");
  const cacheBlock = source.slice(cacheStart, componentStart);
  const componentBlock = source.slice(componentStart);

  assert.match(source, /import\s+\{\s*unstable_cache\s*\}\s+from "next\/cache"/);
  assert.match(source, /const getTopProductsCached = unstable_cache\(/);
  assert.match(source, /"storefront-top-products"/);
  assert.match(cacheBlock, /tags:\s*\[STOREFRONT_HOME_CACHE_TAG\]/);
  assert.doesNotMatch(cacheBlock, /revalidate:/);
  assert.doesNotMatch(cacheBlock, /getWishlistSnapshot\(/);
  assert.match(componentBlock, /getWishlistSnapshot\(/);
});

test("homepage shared reads are tag-only and filter hero time outside cache", () => {
  const source = readSource("src/features/storefront/server/cached-home.ts");

  assert.match(source, /getAdminHeroCampaignsPageData\(\)/);
  assert.match(source, /const getHeroSourceCached = unstable_cache\(/);
  assert.match(source, /export const getHeroBundleCached = async/);
  assert.match(source, /campaigns\.filter\(\s*\(campaign\)/);
  assert.match(source, /campaign\.isEnabled/);
  assert.match(source, /campaign\.startsAt/);
  assert.match(source, /campaign\.endsAt/);
  assert.match(source, /tags:\s*\[STOREFRONT_HOME_CACHE_TAG\]/);
  assert.match(source, /tags:\s*\[STOREFRONT_LEADERBOARD_CACHE_TAG\]/);
  assert.doesNotMatch(source, /revalidate:/);
});

test("successful mutations invalidate their public cache tags", () => {
  const categoriesActions = readSource("src/features/admin-categories/actions.ts");
  const campaignActions = readSource("src/features/admin-campaigns/actions.ts");
  const gameActions = readSource("src/features/admin-game/actions.ts");
  const gameFinishRoute = readSource(
    "src/app/api/game/session/[id]/finish/route.ts",
  );
  const adminProductActions = readSource("src/features/admin-products/actions.ts");
  const checkoutActions = readSource("src/features/commerce/actions/checkout.ts");
  const quickCheckoutActions = readSource("src/features/commerce/actions/product.ts");

  assert.match(
    categoriesActions,
    /revalidateTag\(CATALOG_NAV_CACHE_TAG,\s*"max"\)/,
  );
  assert.match(
    campaignActions,
    /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/,
  );
  assert.match(campaignActions, /setShowDefaultHero[\s\S]*revalidateHeroCampaigns\(\)/);
  assert.match(
    gameActions,
    /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/,
  );
  assert.match(
    gameFinishRoute,
    /revalidateTag\(STOREFRONT_LEADERBOARD_CACHE_TAG,\s*"max"\)/,
  );
  assert.match(
    adminProductActions,
    /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/,
  );
  assert.match(
    checkoutActions,
    /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/,
  );
  assert.match(
    quickCheckoutActions,
    /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/,
  );
});

test("Cloudflare storefront purge uses scoped prefixes and is non-blocking", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const warnings: string[] = [];

  const purged = await purgeCloudflareStorefrontCache({
    zoneId: "zone-id",
    token: "purge-token",
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
    warn: (message) => warnings.push(message),
  });

  assert.equal(purged, true);
  assert.equal(warnings.length, 0);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0]?.url,
    "https://api.cloudflare.com/client/v4/zones/zone-id/purge_cache",
  );
  assert.equal(calls[0]?.init?.method, "POST");
  assert.equal(
    calls[0]?.init?.headers && (calls[0].init.headers as Record<string, string>).Authorization,
    "Bearer purge-token",
  );
  assert.deepEqual(JSON.parse(String(calls[0]?.init?.body)), {
    prefixes: [
      "https://cinstit.md/",
      "https://www.cinstit.md/",
    ],
  });

  const skipped = await purgeCloudflareStorefrontCache({
    zoneId: "",
    token: "",
    fetchImpl: async () => {
      throw new Error("should not call fetch");
    },
  });
  assert.equal(skipped, false);
});
