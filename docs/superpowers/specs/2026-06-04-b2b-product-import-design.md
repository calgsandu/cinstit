# B2B Product Import (Ultra eShop_MD) — Design

Date: 2026-06-04

## Problem

The admin signed a B2B contract with Ultra (eShop_MD). Ultra exposes a read-only
REST API for their catalog (products, prices, quantities, categories, brands,
currency rate). We want to do a **one-time bulk import** of Ultra products into
the e-cinstit database so the admin doesn't enter them by hand.

## Goals

- One-time bulk import of Ultra products into e-cinstit as **draft (inactive)**
  products, so nothing incomplete shows on the public storefront.
- Idempotent: re-running updates instead of duplicating.
- Match-or-create brands and categories.
- Convert dealer price (USD) to MDL/LEI for a sensible starting price.
- Stay within Ultra's hard limit of **1000 API requests/day**.
- Run safely: dry-run first, then against a Neon test branch, then prod.

## Non-Goals

- No continuous/scheduled sync (one-time only; idempotent re-run is enough).
- No images or descriptions (Ultra API provides none). Admin adds them later
  using the existing variant image manager.
- No attribute/value import: the Ultra API returns no product attributes, so
  there is nothing to match-or-create. Imported variants have no attributes;
  the admin adds them in review via the existing wizard flow.
- No order placement / write-back to Ultra.

## Hard constraints (from Ultra's email, 2026-05-27)

- **1000 API requests/day.** This shapes the whole fetch strategy.
- Token issued via REST auth, renews every 24h.
- Only GET methods for Products, Quantity, Prices, Categories, Brands, plus a
  currency-rate method (updated daily 10:00–10:15).
- Price type shown per contract (the authenticated account's dealer price type).

### Request-budget rule (critical)

**Never call per-product endpoints in a loop.** The list endpoint
`GET /product` already returns, for each product: `ultra_code`, `ultra_uuid`,
`product_name`, `quantity`, `brand{uuid,name}`, `category{uuid,name}`,
`price{amount,currency,price_type}`, `updated_at`. That is everything the import
needs. So the entire import costs:

```
requests = 1 (auth) + 1 (currency) + ceil(N / 1000) (paginated /product)
```

For any realistic catalog this is well under 10 requests. Do NOT use
`/product/:id`, `/price/:id`, `/quantity/:id`, or batch-by-code in a loop.

## Credentials & configuration (env only)

All secrets live in `.env.local` (gitignored) and Vercel env — never in code,
spec, or commits. Env vars:

- `ULTRA_API_BASE_URL` — API base. Web login is `https://eshop.ultra.md/login`;
  the exact API base/prefix (e.g. `https://eshop.ultra.md` or `.../api`) is
  confirmed at run time against the docs/Postman collection.
- `ULTRA_API_USERNAME`, `ULTRA_API_PASSWORD` — the eShop login credentials.
- `ULTRA_USD_MDL_RATE` — fallback USD→MDL rate used only if the API currency
  method is unavailable.

The auth credentials Ultra provided are stored only in `.env.local` when running;
they are deliberately absent from this document.

## Architecture

A single CLI script run with `tsx`, registered as an npm script:

- File: `scripts/import-ultra-products.ts`
- Script: `pnpm import:ultra` (with `--dry-run` and an optional rate override)

The script is a thin orchestration layer over small, testable pure helpers:

- `scripts/ultra/ultra-client.ts` — typed Ultra API client: `authenticate()`,
  `fetchAllProducts()` (handles pagination at `limit=1000`), `fetchCurrencyRate()`.
  Network only; no DB.
- `src/features/admin-products/import/ultra-mapping.ts` — **pure** transform from
  an Ultra product to an e-cinstit insert shape. No network, no DB. Unit-tested.
- `scripts/ultra/ultra-import.ts` — DB upsert: match-or-create brand/category,
  upsert product+variant+price+stock via drizzle. Uses the project's `db`.

Keeping the pure mapping separate from network and DB lets us unit-test the
risky transform logic with `node:test` (the repo's runner), while the I/O stays
in thin, manually-verified shells.

## Data flow

1. **Auth** — `POST {base}/auth/token` with `{username, password}` →
   `{access_token, expires_in, ...}`. Use `Authorization: Bearer <token>` after.
2. **Currency** — fetch the daily USD→MDL rate from the API currency method once.
   On failure, fall back to `ULTRA_USD_MDL_RATE`. Log which was used.
3. **Fetch products** — `GET {base}/product?limit=1000&offset=K`, looping K by
   1000 until a page returns fewer than 1000 items. Accumulate all products.
4. **Transform + upsert** — for each Ultra product (in a DB transaction per
   product, or batched):
   - `brand`: find `branduri` by slug(name); create if missing.
   - `category`: find `categorii` by slug(name); create as top-level if missing.
   - `product`: upsert `produse` (nume=product_name, slug=unique slug,
     brandId, categorieId, descriere=null).
   - `variant`: upsert `varianteProduse` matched by `sku = ultra_code`;
     `esteActiva = false` (draft). nume/slug from product_name.
   - `price`: one `preturi` row, `tip = standard`,
     `valoare = round(amount * rate, 2)` (USD→MDL).
   - `stock`: set initial stock = `quantity` via the existing stock mechanism.
   - `images`: none.
5. **Report** — print a summary: created / updated / skipped / errors, plus the
   total API requests used (to prove we stayed under budget).

## Idempotency

Natural key = **`varianteProduse.sku = ultra_code`**. On re-run: if a variant
with that sku exists, update (price, stock, name, brand/category links) instead
of inserting; otherwise create. No schema migration required.

(If a robust future re-sync is ever wanted, a dedicated `external_ultra_uuid`
column would be more durable than sku — out of scope for this one-time import.)

## Slugs & collisions

Generate slugs from names with the project's slug helper. On a uniqueness
collision (product/variant/category/brand), append a numeric suffix (`-2`, `-3`)
until unique, matching how the existing catalog enforces unique slugs.

## Error handling

- Auth failure or missing env → abort early with a clear message; zero writes.
- A single product that fails to map/insert is logged and skipped; the run
  continues and the failure count is reported (one bad row doesn't abort the
  batch).
- `--dry-run` performs all fetch + transform + match logic and prints what would
  change, but performs **no writes**.
- The script respects the request budget and aborts if pagination would exceed a
  safety cap (configurable, default well under 1000).

## Execution safety

1. Run with `--dry-run` first; review the summary.
2. Create a **Neon test branch** (via the Neon MCP), point `DATABASE_URL` at it,
   run the real import there, and inspect the data (counts, sample products,
   brand/category creation, prices).
3. Only after the test branch looks correct, run against production.
4. Everything imported is **draft (inactive)** → zero public storefront impact
   until the admin reviews and activates.

## Testing

The repo runs `node:test` over `tsc` (`pnpm test:payments`) — no DOM/integration
harness. Unit-test the **pure mapping** in
`src/features/admin-products/import/ultra-mapping.ts`:

- USD→MDL conversion rounds correctly to 2 decimals at a given rate.
- A full Ultra product maps to the expected product/variant/price/stock shape
  with `esteActiva = false` and `sku = ultra_code`.
- Missing/zero quantity, missing brand, or missing category are handled
  (null category allowed; brand/category create-or-link decided by the upsert
  layer, not the pure mapper).
- Slug generation produces valid slugs from names.

Add `tests/payments/ultra-mapping.test.ts` and register the mapping module in
`tsconfig.payments-tests.json`'s `include` array (allowlist). The API client and
DB upsert layers are verified manually via dry-run + the Neon test branch.

## Affected files

- New: `scripts/import-ultra-products.ts` (CLI entry)
- New: `scripts/ultra/ultra-client.ts` (API client)
- New: `scripts/ultra/ultra-import.ts` (DB upsert)
- New: `src/features/admin-products/import/ultra-mapping.ts` (pure transform)
- New: `tests/payments/ultra-mapping.test.ts`
- Edit: `tsconfig.payments-tests.json` (add mapping module to `include`)
- Edit: `package.json` (add `import:ultra` script)
- Edit: `.env.local` (add `ULTRA_*` vars — local only, not committed)

## Open items to confirm at run time

- Exact API base URL / path prefix for Ultra (`ULTRA_API_BASE_URL`).
- Exact shape of the currency-rate endpoint (not in the v1.0 doc; from the
  2026-05-27 email). Fallback rate covers the gap.
- Which `price_type` the contract account returns (used as-is; it's the dealer
  cost we convert).
