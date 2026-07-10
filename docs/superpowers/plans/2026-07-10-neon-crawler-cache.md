# Neon Crawler Cache Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent crawler-only storefront traffic from continuously waking Neon while preserving Google indexing and immediate cache refresh after real data mutations.

**Architecture:** Shared public database reads use Next.js `unstable_cache` entries with tag-only invalidation and no finite TTL. Mutation boundaries invalidate focused tags, while a pure bot-policy helper blocks AhrefsBot in middleware and `robots.txt` without blocking Googlebot.

**Tech Stack:** Next.js 16 App Router, TypeScript, Drizzle ORM, Neon Postgres, Node test runner, Coolify.

## Global Constraints

- Keep Googlebot access intact for search indexing.
- Reject AhrefsBot before storefront rendering.
- Never place user-specific wishlist, authentication, cart, checkout, or account data in shared caches.
- Public cache entries must not contain a finite `revalidate` TTL.
- Hero start/end transitions must be evaluated from cached definitions on every render.
- Existing unrelated worktree changes must remain unstaged and uncommitted.

---

### Task 1: Persistent public storefront caches

**Files:**
- Modify: `src/features/storefront/server/cache-tags.ts`
- Modify: `src/features/storefront/server/cached-home.ts`
- Modify: `src/features/catalog/server/categories.ts`
- Modify: `src/features/catalog/components/ProductsTop.tsx`
- Modify: `src/features/storefront/components/GameTeaser.tsx`
- Modify: `src/features/storefront/components/Hero.tsx`
- Modify: `tests/catalog/public-storefront-cache.test.ts`

**Interfaces:**
- Produces: `CATALOG_NAV_CACHE_TAG`, `STOREFRONT_HOME_CACHE_TAG`, and `STOREFRONT_LEADERBOARD_CACHE_TAG` string constants.
- Produces: `getHeroBundleCached(): Promise<{ campaigns: HeroCampaign[]; settings: { showDefaultHero: boolean } }>`.
- Produces: `getJocActivCached(): Promise<boolean>` and `getLeaderboardCached(limit?: number)`.

- [ ] **Step 1: Write failing source-level cache tests**

Update `tests/catalog/public-storefront-cache.test.ts` so it asserts all three tag constants exist, cached readers reference the correct tags, no cached reader contains `revalidate:`, hero definitions are filtered by `startsAt`, `endsAt`, and `isEnabled` outside the `unstable_cache` callback, and wishlist loading remains outside `getTopProductsCached`.

- [ ] **Step 2: Run the catalog/game suite and verify RED**

Run: `pnpm test:game`

Expected: FAIL because the current readers use `revalidate: 300` or `revalidate: 60`, navigation lacks its dedicated tag, and hero filtering occurs inside the database query.

- [ ] **Step 3: Implement dependency-free cache tags**

Set `src/features/storefront/server/cache-tags.ts` to export:

```ts
export const CATALOG_NAV_CACHE_TAG = "catalog-navigation";
export const STOREFRONT_HOME_CACHE_TAG = "storefront-home";
export const STOREFRONT_LEADERBOARD_CACHE_TAG = "storefront-leaderboard";
```

- [ ] **Step 4: Implement tag-only shared readers**

In `cached-home.ts`, cache all hero definitions from `getAdminHeroCampaignsPageData()` plus storefront settings, then filter definitions after the cached call:

```ts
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
    campaigns: source.campaigns.filter((campaign) =>
      campaign.isEnabled &&
      new Date(campaign.startsAt).getTime() <= now &&
      now <= new Date(campaign.endsAt).getTime(),
    ),
  };
};
```

Remove finite `revalidate` values from the game visibility, leaderboard, top-products, and category-navigation caches. Add `CATALOG_NAV_CACHE_TAG` to navigation, `STOREFRONT_HOME_CACHE_TAG` to game visibility and top products, and `STOREFRONT_LEADERBOARD_CACHE_TAG` to leaderboard.

- [ ] **Step 5: Run the suite and verify GREEN**

Run: `pnpm test:game`

Expected: 0 failures, including the persistent-cache assertions.

- [ ] **Step 6: Commit the persistent-cache task**

```bash
git add src/features/storefront/server/cache-tags.ts \
  src/features/storefront/server/cached-home.ts \
  src/features/storefront/components/GameTeaser.tsx \
  src/features/storefront/components/Hero.tsx \
  src/features/catalog/server/categories.ts \
  src/features/catalog/components/ProductsTop.tsx \
  tests/catalog/public-storefront-cache.test.ts
git commit -m "Cache public storefront reads by tag"
```

### Task 2: Mutation-driven invalidation

**Files:**
- Modify: `src/features/admin-categories/actions.ts`
- Modify: `src/features/admin-campaigns/actions.ts`
- Modify: `src/features/admin-game/actions.ts`
- Modify: `src/features/admin-products/actions.ts`
- Modify: `src/app/api/game/session/[id]/finish/route.ts`
- Modify: `src/features/commerce/actions/checkout.ts`
- Modify: `src/features/commerce/actions/product.ts`
- Modify: `tests/catalog/public-storefront-cache.test.ts`

**Interfaces:**
- Consumes: cache tag constants from Task 1.
- Produces: mutation paths that call `revalidateTag(tag, "max")` only after successful writes.

- [ ] **Step 1: Add failing invalidation assertions**

Extend `tests/catalog/public-storefront-cache.test.ts` to assert:

```ts
assert.match(categoriesActions, /revalidateTag\(CATALOG_NAV_CACHE_TAG,\s*"max"\)/);
assert.match(campaignActions, /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/);
assert.match(gameActions, /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/);
assert.match(gameFinishRoute, /revalidateTag\(STOREFRONT_LEADERBOARD_CACHE_TAG,\s*"max"\)/);
assert.match(productActions, /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/);
assert.match(checkoutActions, /revalidateTag\(STOREFRONT_HOME_CACHE_TAG,\s*"max"\)/);
```

- [ ] **Step 2: Run the suite and verify RED**

Run: `pnpm test:game`

Expected: FAIL because mutation files do not yet reference the new tags.

- [ ] **Step 3: Add invalidation at centralized mutation boundaries**

Use `revalidateTag(tag, "max")` in the existing helpers:

```ts
const revalidateProducts = () => {
  revalidatePath(productsPath);
  revalidatePath("/dashboard/produse/adauga");
  revalidatePath(brandsPath);
  revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
};
```

Add the equivalent tag invalidation to `revalidateCategories`, `revalidateHeroCampaigns`, and the admin-game `getSnapshot` helper. Ensure `setShowDefaultHeroAction` also invokes the hero invalidation helper.

After a successful `finishGameSession`, invalidate `STOREFRONT_LEADERBOARD_CACHE_TAG` before returning the response. After successful checkout and quick-checkout calls, invalidate `STOREFRONT_HOME_CACHE_TAG` so stock-dependent top products refresh.

- [ ] **Step 4: Run the suite and verify GREEN**

Run: `pnpm test:game`

Expected: 0 failures and all invalidation assertions pass.

- [ ] **Step 5: Commit the invalidation task**

```bash
git add src/features/admin-categories/actions.ts \
  src/features/admin-campaigns/actions.ts \
  src/features/admin-game/actions.ts \
  src/features/admin-products/actions.ts \
  'src/app/api/game/session/[id]/finish/route.ts' \
  src/features/commerce/actions/checkout.ts \
  src/features/commerce/actions/product.ts \
  tests/catalog/public-storefront-cache.test.ts
git commit -m "Invalidate storefront caches after mutations"
```

### Task 3: Commercial crawler policy

**Files:**
- Create: `src/lib/security/bot-policy.ts`
- Create: `tests/catalog/bot-policy.test.ts`
- Modify: `tsconfig.game-tests.json`
- Modify: `middleware.ts`
- Modify: `src/app/robots.ts`

**Interfaces:**
- Produces: `isBlockedCrawlerUserAgent(userAgent: string | null): boolean`.
- Consumes: the helper from middleware before request rendering.

- [ ] **Step 1: Write failing pure bot-policy tests**

Create `tests/catalog/bot-policy.test.ts`:

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { isBlockedCrawlerUserAgent } from "@/lib/security/bot-policy";

test("blocks AhrefsBot case-insensitively", () => {
  assert.equal(isBlockedCrawlerUserAgent("Mozilla/5.0 AhrefsBot/7.0"), true);
  assert.equal(isBlockedCrawlerUserAgent("ahrefsbot"), true);
});

test("allows Googlebot, browsers, and missing user agents", () => {
  assert.equal(isBlockedCrawlerUserAgent("Googlebot/2.1"), false);
  assert.equal(isBlockedCrawlerUserAgent("Mozilla/5.0 Chrome/150"), false);
  assert.equal(isBlockedCrawlerUserAgent(null), false);
});
```

Add `src/lib/security/bot-policy.ts` to `tsconfig.game-tests.json` so the test compiles.

- [ ] **Step 2: Run the suite and verify RED**

Run: `pnpm test:game`

Expected: TypeScript compilation FAIL because `bot-policy.ts` does not exist.

- [ ] **Step 3: Implement and wire the policy**

Create the pure helper:

```ts
const BLOCKED_CRAWLER_TOKENS = ["ahrefsbot"] as const;

export const isBlockedCrawlerUserAgent = (userAgent: string | null) => {
  const normalized = userAgent?.toLowerCase() ?? "";
  return BLOCKED_CRAWLER_TOKENS.some((token) => normalized.includes(token));
};
```

At the start of middleware, return `new NextResponse("Forbidden", { status: 403 })` when the helper blocks the request. Add a specific `AhrefsBot` rule with `disallow: "/"` before the wildcard rule in `robots.ts`.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `pnpm test:game`

Expected: bot-policy tests and all existing tests pass.

- [ ] **Step 5: Commit the crawler-policy task**

```bash
git add src/lib/security/bot-policy.ts tests/catalog/bot-policy.test.ts \
  tsconfig.game-tests.json middleware.ts src/app/robots.ts
git commit -m "Block nonessential commercial crawlers"
```

### Task 4: Verification, commit, deploy, and runtime confirmation

**Files:**
- Verify all files from Tasks 1-3.

**Interfaces:**
- Consumes: complete implementation.
- Produces: production deployment on Coolify and evidence-backed Neon state.

- [ ] **Step 1: Run fresh verification**

Run:

```bash
pnpm test:game
pnpm exec eslint middleware.ts src/app/robots.ts src/lib/security/bot-policy.ts \
  src/features/storefront/server/cache-tags.ts \
  src/features/storefront/server/cached-home.ts \
  src/features/catalog/server/categories.ts \
  src/features/catalog/components/ProductsTop.tsx \
  src/features/admin-categories/actions.ts \
  src/features/admin-campaigns/actions.ts \
  src/features/admin-game/actions.ts \
  src/features/admin-products/actions.ts \
  'src/app/api/game/session/[id]/finish/route.ts' \
  src/features/commerce/actions/checkout.ts \
  src/features/commerce/actions/product.ts \
  tests/catalog/public-storefront-cache.test.ts \
  tests/catalog/bot-policy.test.ts
pnpm build
git diff --check
```

Expected: all commands exit 0. The known dynamic-server diagnostic may appear during build, followed by successful completion.

- [ ] **Step 2: Review committed and remaining changes**

Confirm Tasks 1-3 are committed, the plan file is the only remaining in-scope
change, and unrelated worktree changes remain unstaged. Commit the plan with:

```bash
git add docs/superpowers/plans/2026-07-10-neon-crawler-cache.md
git commit -m "Add Neon crawler cache implementation plan"
```

- [ ] **Step 3: Push and deploy**

Push `main`, open the existing Coolify application, and redeploy the latest commit. Confirm the running container image tag equals the pushed commit SHA and the site returns HTTP 200.

- [ ] **Step 4: Verify production behavior**

Verify:

- `/api/health` returns `{ "status": "ok", "checkedAt": ... }` without DB fields.
- An AhrefsBot request receives 403.
- A Googlebot request does not receive 403.
- Repeated public requests reuse cache after the initial fill.
- Neon MCP still reports `suspend_timeout_seconds: 300` and eventually reports `current_state: "idle"` when no real shopper activity occurs.
