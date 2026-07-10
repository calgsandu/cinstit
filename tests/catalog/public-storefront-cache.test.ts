import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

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
