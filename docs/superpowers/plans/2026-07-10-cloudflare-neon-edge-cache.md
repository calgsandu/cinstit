# Cloudflare Neon Edge Cache Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve anonymous Cinstit storefront traffic from Cloudflare's edge so crawlers stop repeatedly activating Neon.

**Architecture:** Cloudflare becomes authoritative DNS and proxies web requests only. An edge Cache Rule handles anonymous catalog HTML. A small Next.js client purges Cloudflare after catalog mutations while allowing the mutation to succeed even if Cloudflare is unavailable.

**Tech Stack:** Cloudflare DNS, Cache Rules and Purge API; Coolify; Next.js 16; TypeScript; Node test runner.

## Global Constraints

- Preserve every Resend DNS record and keep `cinstit.md` verified in Resend.
- Use Full (strict) TLS from Cloudflare to Coolify.
- Never cache requests with `__Secure-neon-auth.session_token`, `neon-auth.session_token`, or `cart_user_id`.
- Never cache API, admin, account, authentication, cart, wishlist, checkout, payment, or mutation paths.
- Cloudflare purge errors must be logged without failing checkout or admin changes.

---

### Task 1: Migrate DNS and protect mail routing

**Systems:** Cloudflare dashboard, IPHost domain manager, Coolify.

**Produces:** Cloudflare-authoritative DNS, proxied website records, DNS-only mail routing, and strict origin TLS.

- [ ] **Step 1: Add the Cloudflare zone and import DNS**

Add `cinstit.md` to Cloudflare. Confirm imported records include the Resend verification TXT/CNAME records and `A cinstit.md` plus `A www` pointing to `65.21.183.108`.

- [ ] **Step 2: Keep SMTP off Cloudflare's HTTP proxy**

Create `mail.cinstit.md A 65.21.183.108` as DNS-only. Replace the existing priority-0 MX target with `mail.cinstit.md`.

- [ ] **Step 3: Change nameservers at IPHost**

Replace `dns1.innovahosting.net` and `dns2.innovahosting.net` with the two Cloudflare nameservers assigned to the new zone. Wait for Cloudflare to report Active.

- [ ] **Step 4: Activate proxy and TLS**

Set only the `cinstit.md` and `www` web A records to proxied. Keep `mail` DNS-only. Set Cloudflare SSL/TLS mode to Full (strict).

- [ ] **Step 5: Verify DNS**

```bash
dig +short NS cinstit.md
dig +short A cinstit.md
dig +short A mail.cinstit.md
dig +short MX cinstit.md
curl -sSI https://cinstit.md/
```

Expected: Cloudflare nameservers and edge IPs for the website; direct server IP for `mail`; MX points to `mail.cinstit.md`; HTTPS succeeds.

### Task 2: Add a non-fatal Cloudflare purge client

**Files:**
- Create: `src/lib/cloudflare/cache.ts`
- Test: `tests/catalog/cloudflare-cache-purge.test.ts`
- Modify: `tsconfig.game-tests.json`

**Interfaces:** Produces `purgeCloudflarePrefixes(prefixes: readonly string[]): Promise<void>`; reads `CLOUDFLARE_ZONE_ID` and `CLOUDFLARE_CACHE_PURGE_TOKEN`.

- [ ] **Step 1: Write failing tests**

```ts
test("does not call Cloudflare when purge credentials are absent", async () => {
  await purgeCloudflarePrefixes(["cinstit.md/product/"]);
  assert.equal(fetchCalls.length, 0);
});

test("purges prefixes with a bearer token", async () => {
  await purgeCloudflarePrefixes(["cinstit.md/product/"]);
  assert.deepEqual(fetchCalls[0]?.body, { prefixes: ["cinstit.md/product/"] });
});

test("logs and resolves when Cloudflare rejects the purge", async () => {
  await purgeCloudflarePrefixes(["cinstit.md/product/"]);
  assert.equal(warnings.length, 1);
});
```

- [ ] **Step 2: Verify RED**

Run: `pnpm test:game`

Expected: failure because `@/lib/cloudflare/cache` does not exist.

- [ ] **Step 3: Implement the minimal client**

```ts
export async function purgeCloudflarePrefixes(prefixes: readonly string[]) {
  const zoneId = process.env.CLOUDFLARE_ZONE_ID?.trim();
  const token = process.env.CLOUDFLARE_CACHE_PURGE_TOKEN?.trim();
  if (!zoneId || !token || prefixes.length === 0) return;
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
      { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [...prefixes] }) },
    );
    if (!response.ok) console.warn("[cloudflare-cache] purge failed", response.status);
  } catch (error) {
    console.warn("[cloudflare-cache] purge request failed", error);
  }
}
```

- [ ] **Step 4: Verify GREEN and commit**

Run: `pnpm test:game`

Expected: all tests pass.

```bash
git add src/lib/cloudflare/cache.ts tests/catalog/cloudflare-cache-purge.test.ts tsconfig.game-tests.json
git commit -m "Add Cloudflare cache purge client"
```

### Task 3: Purge after catalog-changing mutations

**Files:**
- Modify: `src/features/admin-products/actions.ts`
- Modify: `src/features/admin-categories/actions.ts`
- Modify: `src/features/commerce/actions/product.ts`
- Modify: `src/features/commerce/actions/checkout.ts`
- Modify: `tests/catalog/public-storefront-cache.test.ts`

**Interfaces:** Consumes `purgeCloudflarePrefixes`; uses `cinstit.md/`, `cinstit.md/product/`, `cinstit.md/categorie/`, and `cinstit.md/produse-top` after successful transactions.

- [ ] **Step 1: Write the failing test**

```ts
test("catalog mutations purge Cloudflare public storefront prefixes", () => {
  assert.match(adminProducts, /purgeCloudflarePrefixes/);
  assert.match(adminCategories, /purgeCloudflarePrefixes/);
  assert.match(checkout, /purgeCloudflarePrefixes/);
});
```

- [ ] **Step 2: Verify RED**

Run: `pnpm test:game`

Expected: the test fails because actions do not import the purge client.

- [ ] **Step 3: Add purge calls next to successful revalidation**

```ts
void purgeCloudflarePrefixes([
  "cinstit.md/",
  "cinstit.md/product/",
  "cinstit.md/categorie/",
  "cinstit.md/produse-top",
]);
```

Call only after existing database work succeeds and keep the invocation non-blocking.

- [ ] **Step 4: Verify and commit**

```bash
pnpm test:game
pnpm exec eslint src/lib/cloudflare src/features/admin-products/actions.ts src/features/admin-categories/actions.ts src/features/commerce/actions/product.ts src/features/commerce/actions/checkout.ts tests/catalog
git add src/lib/cloudflare src/features/admin-products/actions.ts src/features/admin-categories/actions.ts src/features/commerce/actions/product.ts src/features/commerce/actions/checkout.ts tests/catalog
git commit -m "Purge Cloudflare after catalog changes"
```

### Task 4: Configure edge cache and deployment secrets

**Systems:** Cloudflare dashboard, Coolify.

- [ ] **Step 1: Create and store a least-privilege token**

Create a zone-scoped Cloudflare API token with only Cache Purge permission. Save it only as `CLOUDFLARE_CACHE_PURGE_TOKEN` in Coolify production secrets and save the zone ID as `CLOUDFLARE_ZONE_ID`.

- [ ] **Step 2: Add the anonymous storefront Cache Rule**

```text
(http.request.method in {"GET" "HEAD"}
 and http.host in {"cinstit.md" "www.cinstit.md"}
 and (http.request.uri.path eq "/"
      or starts_with(http.request.uri.path, "/product/")
      or starts_with(http.request.uri.path, "/categorie/")
      or http.request.uri.path eq "/produse-top")
 and not (http.cookie contains "__Secure-neon-auth.session_token=")
 and not (http.cookie contains "neon-auth.session_token=")
 and not (http.cookie contains "cart_user_id="))
```

Set eligible for cache, override origin cache-control at the edge, cache HTTP 200 for one hour, and do not cache redirects or errors.

- [ ] **Step 3: Redeploy and verify**

Redeploy `cinstit:main` from Coolify. Two anonymous requests to a product must transition from `CF-Cache-Status: MISS` to `HIT`; a request with `Cookie: cart_user_id=test` must bypass cache.

### Task 5: Verify Resend, bot policy, and Neon idling

- [ ] **Step 1: Confirm Resend remains verified**

Check the Resend Domains dashboard and preserve all imported Resend records.

- [ ] **Step 2: Confirm public behavior**

Verify `/api/health` stays database-free, Ahrefs receives 403, and Googlebot product requests receive 200 with a Cloudflare cache status.

- [ ] **Step 3: Verify purge and idle**

After a controlled catalog mutation, confirm the next public product request is a cache MISS. Leave the app without uncached database traffic for more than five minutes and confirm Neon can suspend.
