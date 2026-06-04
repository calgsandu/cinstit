# B2B Product Import (Ultra eShop_MD) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-time, idempotent CLI import that pulls Ultra eShop_MD products into the e-cinstit database as draft (inactive) products, match-or-creating brands and categories, converting USD dealer prices to MDL.

**Architecture:** A `tsx` CLI script orchestrates three focused units: a pure transform (`ultra-mapping.ts`, unit-tested), a network client (`ultra-client.ts`), and a DB upsert layer (`ultra-import.ts`) that reuses existing catalog helpers (`createBrand`, `saveVariantPrice`, `adjustVariantStock`). Stays within Ultra's 1000-requests/day limit by using only the paginated `/product` list endpoint.

**Tech Stack:** TypeScript, `tsx`, `dotenv`, Drizzle (Postgres/Neon), `node:test`.

**Spec:** `docs/superpowers/specs/2026-06-04-b2b-product-import-design.md`

---

## Notes for the implementer

- **Request budget is sacred.** Only call `POST /auth/token` once and
  `GET /product?limit=1000&offset=K` per page. Never call per-product endpoints.
- Secrets live in `.env.local` only (gitignored). Never commit credentials.
- The repo's test runner is `node:test` over `tsc` (`pnpm test:payments`); only
  the pure mapping is unit-tested. Client + DB layers are verified via dry-run
  and a Neon test branch.
- Reusable existing helpers (in `src/features/catalog/server/products.ts`):
  - `createBrand({ name, slug })` → `{ id }`
  - `saveVariantPrice({ variantId, tip, valoare, valuta, validDin })`
  - `adjustVariantStock({ variantId, delta, motiv, nota? })` — `motiv` enum
    includes `"import"`; `delta` must be non-zero.
- `produse.categorieId`/`subcategorieId` are nullable. `varianteProduse.sku` is
  the idempotency key. `esteActiva = false` => draft.
- Slug helper: `generateSlug(text, maxLength?)` from `@/lib/utils/slug`.

---

## Task 1: Pure mapping module + unit tests (TDD)

**Files:**
- Create: `src/features/admin-products/import/ultra-mapping.ts`
- Create: `tests/payments/ultra-mapping.test.ts`
- Modify: `tsconfig.payments-tests.json` (add the module to `include`)

- [ ] **Step 1: Register the module in the test tsconfig**

In `tsconfig.payments-tests.json`, add to the `include` array:

```json
    "src/features/admin-products/import/ultra-mapping.ts",
```

- [ ] **Step 2: Write the failing test**

Create `tests/payments/ultra-mapping.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  convertUsdToMdl,
  mapUltraProduct,
  type UltraProduct,
} from "../../src/features/admin-products/import/ultra-mapping";

const baseProduct: UltraProduct = {
  ultra_code: "PROD001",
  ultra_uuid: "uuid-1",
  product_name: "  Apple iPhone 17 Pro  ",
  quantity: 50,
  brand: { uuid: "b-1", name: "Apple" },
  category: { uuid: "c-1", name: "Smartphones" },
  price: { amount: 100, currency: "USD", price_type: "dealer_a" },
  updated_at: "2025-11-13T10:00:00Z",
};

test("convertUsdToMdl multiplies and rounds to 2 decimals", () => {
  assert.equal(convertUsdToMdl(100, 17.5), 1750);
  assert.equal(convertUsdToMdl(99.99, 17.5), 1749.83);
  assert.equal(convertUsdToMdl(0, 17.5), 0);
});

test("mapUltraProduct builds the draft import shape", () => {
  const mapped = mapUltraProduct(baseProduct, 17.5);
  assert.equal(mapped.ultraCode, "PROD001");
  assert.equal(mapped.productName, "Apple iPhone 17 Pro");
  assert.equal(mapped.productSlug, "apple-iphone-17-pro");
  assert.equal(mapped.brandName, "Apple");
  assert.equal(mapped.brandSlug, "apple");
  assert.equal(mapped.categoryName, "Smartphones");
  assert.equal(mapped.categorySlug, "smartphones");
  assert.equal(mapped.priceMdl, 1750);
  assert.equal(mapped.quantity, 50);
});

test("mapUltraProduct tolerates missing brand/category and bad quantity", () => {
  const mapped = mapUltraProduct(
    {
      ...baseProduct,
      brand: null,
      category: undefined,
      quantity: -5,
      price: { amount: 0, currency: "USD", price_type: "base" },
    },
    17.5,
  );
  assert.equal(mapped.brandName, null);
  assert.equal(mapped.brandSlug, null);
  assert.equal(mapped.categoryName, null);
  assert.equal(mapped.categorySlug, null);
  assert.equal(mapped.quantity, 0);
  assert.equal(mapped.priceMdl, 0);
});

test("mapUltraProduct throws when ultra_code or name is missing", () => {
  assert.throws(() => mapUltraProduct({ ...baseProduct, ultra_code: "" }, 17.5));
  assert.throws(() =>
    mapUltraProduct({ ...baseProduct, product_name: "   " }, 17.5),
  );
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm test:payments`
Expected: FAIL — cannot find module `ultra-mapping`.

- [ ] **Step 4: Write the implementation**

Create `src/features/admin-products/import/ultra-mapping.ts`:

```ts
import { generateSlug } from "@/lib/utils/slug";

export type UltraNamedRef = { uuid?: string; name?: string } | null | undefined;

export type UltraProduct = {
  ultra_code: string;
  ultra_uuid?: string;
  product_name: string;
  quantity?: number;
  brand?: UltraNamedRef;
  category?: UltraNamedRef;
  price?: {
    amount?: number;
    currency?: string;
    price_type?: string;
  } | null;
  updated_at?: string;
};

export type MappedProduct = {
  ultraCode: string;
  ultraUuid: string | null;
  productName: string;
  productSlug: string;
  brandName: string | null;
  brandSlug: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  priceMdl: number;
  quantity: number;
};

export function convertUsdToMdl(amountUsd: number, rate: number): number {
  if (!Number.isFinite(amountUsd) || !Number.isFinite(rate)) return 0;
  const value = amountUsd * rate;
  if (value <= 0) return 0;
  return Math.round(value * 100) / 100;
}

export function mapUltraProduct(
  product: UltraProduct,
  usdToMdlRate: number,
): MappedProduct {
  const ultraCode = (product.ultra_code ?? "").trim();
  if (!ultraCode) {
    throw new Error("Produs Ultra fara ultra_code.");
  }

  const productName = (product.product_name ?? "").trim();
  if (!productName) {
    throw new Error(`Produs Ultra ${ultraCode} fara nume.`);
  }

  const brandName = product.brand?.name?.trim() || null;
  const categoryName = product.category?.name?.trim() || null;

  const rawQuantity = Number(product.quantity);
  const quantity =
    Number.isFinite(rawQuantity) && rawQuantity > 0 ? Math.trunc(rawQuantity) : 0;

  const amount = Number(product.price?.amount);
  const priceMdl = convertUsdToMdl(
    Number.isFinite(amount) ? amount : 0,
    usdToMdlRate,
  );

  return {
    ultraCode,
    ultraUuid: product.ultra_uuid?.trim() || null,
    productName,
    productSlug: generateSlug(productName) || `produs-${ultraCode.toLowerCase()}`,
    brandName,
    brandSlug: brandName ? generateSlug(brandName) || null : null,
    categoryName,
    categorySlug: categoryName ? generateSlug(categoryName) || null : null,
    priceMdl,
    quantity,
  };
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm test:payments`
Expected: PASS (all ultra-mapping tests + existing suite).

- [ ] **Step 6: Commit**

```bash
git add src/features/admin-products/import/ultra-mapping.ts \
  tests/payments/ultra-mapping.test.ts tsconfig.payments-tests.json
git commit -m "feat(import): pure Ultra product mapping + tests"
```

---

## Task 2: Ultra API client

**Files:**
- Create: `scripts/ultra/ultra-client.ts`

Network-only client. Authenticates once, fetches all products via the paginated
list endpoint, and tracks how many HTTP requests it made (to prove we stayed
under budget). No DB. Verified manually (dry-run in Task 4).

- [ ] **Step 1: Write the client**

Create `scripts/ultra/ultra-client.ts`:

```ts
import type { UltraProduct } from "@/features/admin-products/import/ultra-mapping";

const PAGE_SIZE = 1000;
const MAX_PAGES = 50; // safety cap; 50 * 1000 = 50k products, far under budget

export type UltraClientConfig = {
  baseUrl: string;
  username: string;
  password: string;
};

export class UltraClient {
  private token: string | null = null;
  public requestCount = 0;

  constructor(private readonly config: UltraClientConfig) {}

  private url(path: string): string {
    const base = this.config.baseUrl.replace(/\/+$/, "");
    const suffix = path.startsWith("/") ? path : `/${path}`;
    return `${base}${suffix}`;
  }

  async authenticate(): Promise<void> {
    this.requestCount += 1;
    const res = await fetch(this.url("/auth/token"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: this.config.username,
        password: this.config.password,
      }),
    });
    if (!res.ok) {
      throw new Error(
        `Auth Ultra a esuat (HTTP ${res.status}). Verifica ULTRA_API_* in .env.local.`,
      );
    }
    const data = (await res.json()) as { access_token?: string };
    if (!data.access_token) {
      throw new Error("Auth Ultra: lipseste access_token din raspuns.");
    }
    this.token = data.access_token;
  }

  private authHeaders(): Record<string, string> {
    if (!this.token) throw new Error("UltraClient: apeleaza authenticate() intai.");
    return { authorization: `Bearer ${this.token}` };
  }

  async fetchAllProducts(): Promise<UltraProduct[]> {
    const all: UltraProduct[] = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const offset = page * PAGE_SIZE;
      this.requestCount += 1;
      const res = await fetch(
        this.url(`/product?limit=${PAGE_SIZE}&offset=${offset}`),
        { headers: this.authHeaders(), cache: "no-store" },
      );
      if (!res.ok) {
        throw new Error(`GET /product a esuat (HTTP ${res.status}) la offset ${offset}.`);
      }
      const batch = (await res.json()) as UltraProduct[];
      if (!Array.isArray(batch)) {
        throw new Error("GET /product: raspuns neasteptat (nu e array).");
      }
      all.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
    return all;
  }

  // Best-effort: only attempts if a path is provided, to avoid wasting requests
  // guessing an undocumented endpoint. Returns null if unavailable.
  async fetchCurrencyRate(path: string | null): Promise<number | null> {
    if (!path) return null;
    try {
      this.requestCount += 1;
      const res = await fetch(this.url(path), {
        headers: this.authHeaders(),
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as Record<string, unknown>;
      for (const key of ["usd_mdl", "rate", "value", "USD", "amount"]) {
        const candidate = Number(data[key]);
        if (Number.isFinite(candidate) && candidate > 0) return candidate;
      }
      return null;
    } catch {
      return null;
    }
  }
}
```

- [ ] **Step 2: Verify it compiles**

Run: `pnpm exec tsc --noEmit -p tsconfig.json 2>&1 | grep ultra-client || echo "ultra-client OK"`
Expected: `ultra-client OK` (no type errors referencing the file).

Note: scripts import `@/...` aliases; `tsx` resolves them via the project
tsconfig `paths`. If the alias fails at runtime in Task 4, switch the import to a
relative path (`../../src/features/admin-products/import/ultra-mapping`).

- [ ] **Step 3: Commit**

```bash
git add scripts/ultra/ultra-client.ts
git commit -m "feat(import): Ultra API client (auth + paginated products)"
```

---

## Task 3: DB upsert layer

**Files:**
- Create: `scripts/ultra/ultra-import.ts`

Idempotent upsert: match-or-create brand + category, upsert product+variant by
`sku = ultra_code`, set the standard price and import stock. Reuses
`createBrand`, `saveVariantPrice`, `adjustVariantStock`.

- [ ] **Step 1: Write the upsert layer**

Create `scripts/ultra/ultra-import.ts`:

```ts
import { and, eq, isNull, like, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { branduri, categorii, produse, varianteProduse } from "@/lib/db/schema";
import {
  createBrand,
  saveVariantPrice,
  adjustVariantStock,
} from "@/features/catalog/server";
import type { MappedProduct } from "@/features/admin-products/import/ultra-mapping";

export type ImportOutcome = "created" | "updated";

async function ensureUniqueSlug(
  table: typeof produse | typeof varianteProduse | typeof categorii,
  base: string,
  excludeId?: number,
): Promise<string> {
  let candidate = base || "item";
  let suffix = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(
        and(
          eq(table.slug, candidate),
          excludeId ? sql`${table.id} <> ${excludeId}` : sql`true`,
        ),
      )
      .limit(1);
    if (rows.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function findOrCreateBrand(
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  const [existing] = await db
    .select({ id: branduri.id })
    .from(branduri)
    .where(and(eq(branduri.slug, slug), isNull(branduri.deletedAt)))
    .limit(1);
  if (existing) return existing.id;
  const created = await createBrand({ name, slug });
  return created.id;
}

export async function findOrCreateCategory(
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  const [existing] = await db
    .select({ id: categorii.id })
    .from(categorii)
    .where(and(eq(categorii.slug, slug), isNull(categorii.deletedAt)))
    .limit(1);
  if (existing) return existing.id;
  const uniqueSlug = await ensureUniqueSlug(categorii, slug);
  const [created] = await db
    .insert(categorii)
    .values({ nume: name, slug: uniqueSlug })
    .returning({ id: categorii.id });
  if (!created) throw new Error(`Nu s-a putut crea categoria ${name}.`);
  return created.id;
}

async function setStandardPrice(variantId: number, valoare: number) {
  if (valoare <= 0) return; // price check requires > 0
  await saveVariantPrice({
    variantId,
    tip: "standard",
    valoare,
    valuta: "MDL",
    validDin: new Date().toISOString(),
  });
}

async function setImportStock(variantId: number, targetQuantity: number) {
  const [latest] = await db
    .select({ stocActual: sql<number>`coalesce(max(${sql`stoc_actual`}), 0)` })
    .from(sql`administrare_stock`)
    .where(sql`varianta_produs_id = ${variantId}`);
  // current stock = last ledger value; recompute via adjustVariantStock delta
  const current = Number(latest?.stocActual ?? 0);
  const delta = targetQuantity - current;
  if (delta === 0) return;
  await adjustVariantStock({
    variantId,
    delta,
    motiv: "import",
    nota: "Import B2B Ultra",
  });
}

export async function upsertDraftProduct(
  mapped: MappedProduct,
): Promise<ImportOutcome> {
  const brandId = await findOrCreateBrand(mapped.brandName, mapped.brandSlug);
  const categoryId = await findOrCreateCategory(
    mapped.categoryName,
    mapped.categorySlug,
  );

  const [existingVariant] = await db
    .select({ id: varianteProduse.id, produsId: varianteProduse.produsId })
    .from(varianteProduse)
    .where(
      and(eq(varianteProduse.sku, mapped.ultraCode), isNull(varianteProduse.deletedAt)),
    )
    .limit(1);

  if (existingVariant) {
    await db
      .update(produse)
      .set({ nume: mapped.productName, brandId, categorieId: categoryId })
      .where(eq(produse.id, existingVariant.produsId));
    await db
      .update(varianteProduse)
      .set({ nume: mapped.productName })
      .where(eq(varianteProduse.id, existingVariant.id));
    await setStandardPrice(existingVariant.id, mapped.priceMdl);
    await setImportStock(existingVariant.id, mapped.quantity);
    return "updated";
  }

  const productSlug = await ensureUniqueSlug(produse, mapped.productSlug);
  const [createdProduct] = await db
    .insert(produse)
    .values({
      nume: mapped.productName,
      slug: productSlug,
      descriere: null,
      brandId,
      categorieId: categoryId,
    })
    .returning({ id: produse.id });
  if (!createdProduct) throw new Error(`Nu s-a putut crea produsul ${mapped.ultraCode}.`);

  const variantSlug = await ensureUniqueSlug(varianteProduse, mapped.productSlug);
  const [createdVariant] = await db
    .insert(varianteProduse)
    .values({
      produsId: createdProduct.id,
      nume: mapped.productName,
      slug: variantSlug,
      sku: mapped.ultraCode,
      esteActiva: false, // draft
    })
    .returning({ id: varianteProduse.id });
  if (!createdVariant) throw new Error(`Nu s-a putut crea varianta ${mapped.ultraCode}.`);

  await setStandardPrice(createdVariant.id, mapped.priceMdl);
  await setImportStock(createdVariant.id, mapped.quantity);
  return "created";
}
```

- [ ] **Step 2: Verify it compiles**

Run: `pnpm exec tsc --noEmit -p tsconfig.json 2>&1 | grep ultra-import || echo "ultra-import OK"`
Expected: `ultra-import OK`.

If `administrare_stock` raw-SQL selection causes a type issue, replace the
`setImportStock` query with a typed drizzle select from the `administrareStock`
table import:

```ts
import { administrareStock } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
// ...
const [latest] = await db
  .select({ stocActual: administrareStock.stocActual })
  .from(administrareStock)
  .where(eq(administrareStock.variantaProdusId, variantId))
  .orderBy(desc(administrareStock.createdAt))
  .limit(1);
const current = latest?.stocActual ?? 0;
```

(Prefer this typed version; the raw-SQL form above is a fallback.)

- [ ] **Step 3: Commit**

```bash
git add scripts/ultra/ultra-import.ts
git commit -m "feat(import): Ultra DB upsert (match-or-create brand/category, draft variant)"
```

---

## Task 4: CLI entry + npm script

**Files:**
- Create: `scripts/import-ultra-products.ts`
- Modify: `package.json` (add `import:ultra` script)

- [ ] **Step 1: Write the CLI**

Create `scripts/import-ultra-products.ts`:

```ts
import dotenv from "dotenv";
// Load .env then .env.local (local overrides), matching Next.js precedence.
dotenv.config();
dotenv.config({ path: ".env.local", override: true });

import { UltraClient } from "./ultra/ultra-client";
import { upsertDraftProduct } from "./ultra/ultra-import";
import { mapUltraProduct } from "@/features/admin-products/import/ultra-mapping";

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");

const rateArg = process.argv
  .slice(2)
  .find((a) => a.startsWith("--rate="))
  ?.split("=")[1];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Lipseste ${name} din .env.local.`);
  return value;
}

async function main() {
  const baseUrl = requireEnv("ULTRA_API_BASE_URL");
  const username = requireEnv("ULTRA_API_USERNAME");
  const password = requireEnv("ULTRA_API_PASSWORD");
  const fallbackRate = Number(rateArg ?? process.env.ULTRA_USD_MDL_RATE);
  const currencyPath = process.env.ULTRA_CURRENCY_PATH?.trim() || null;

  if (!Number.isFinite(fallbackRate) || fallbackRate <= 0) {
    throw new Error(
      "Curs USD->MDL invalid. Seteaza ULTRA_USD_MDL_RATE in .env.local sau --rate=NN.",
    );
  }

  const client = new UltraClient({ baseUrl, username, password });
  console.log(`[ultra-import] ${DRY_RUN ? "DRY RUN" : "LIVE"} | base=${baseUrl}`);

  await client.authenticate();
  const apiRate = await client.fetchCurrencyRate(currencyPath);
  const rate = apiRate ?? fallbackRate;
  console.log(
    `[ultra-import] curs USD->MDL = ${rate} (${apiRate ? "din API" : "fallback env"})`,
  );

  const products = await client.fetchAllProducts();
  console.log(`[ultra-import] produse primite: ${products.length}`);

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const product of products) {
    try {
      const mapped = mapUltraProduct(product, rate);
      if (DRY_RUN) {
        skipped += 1;
        continue;
      }
      const outcome = await upsertDraftProduct(mapped);
      if (outcome === "created") created += 1;
      else updated += 1;
    } catch (error) {
      errors.push(
        `${product?.ultra_code ?? "??"}: ${
          error instanceof Error ? error.message : "eroare necunoscuta"
        }`,
      );
    }
  }

  console.log("\n[ultra-import] ===== RAPORT =====");
  console.log(`  create:      ${created}`);
  console.log(`  actualizate: ${updated}`);
  if (DRY_RUN) console.log(`  (dry-run, nescrise): ${skipped}`);
  console.log(`  erori:       ${errors.length}`);
  console.log(`  requesturi API folosite: ${client.requestCount}`);
  if (errors.length > 0) {
    console.log("\n  Primele 20 erori:");
    for (const line of errors.slice(0, 20)) console.log(`   - ${line}`);
  }
  process.exit(errors.length > 0 && created === 0 && updated === 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("[ultra-import] FATAL:", error instanceof Error ? error.message : error);
  process.exit(1);
});
```

- [ ] **Step 2: Add the npm script**

In `package.json` `scripts`, add:

```json
    "import:ultra": "tsx ./scripts/import-ultra-products.ts",
```

- [ ] **Step 3: Verify it compiles + lints**

Run: `pnpm lint 2>&1 | grep -E "ultra|import-ultra" || echo "no lint errors in import files"`
Expected: `no lint errors in import files`.

- [ ] **Step 4: Commit**

```bash
git add scripts/import-ultra-products.ts package.json
git commit -m "feat(import): Ultra import CLI (dry-run, currency, summary)"
```

---

## Task 5: Verification on a Neon test branch, then production

**Files:** none (operational; uses the Neon MCP).

This task is run interactively with the user. Credentials go into `.env.local`
at this point — never before, never committed.

- [ ] **Step 1: Add Ultra credentials to `.env.local`**

Append to `.env.local` (gitignored):

```
ULTRA_API_BASE_URL=https://eshop.ultra.md
ULTRA_API_USERNAME=<<eShop login email>>
ULTRA_API_PASSWORD=<<eShop password>>
ULTRA_USD_MDL_RATE=17.5
# Optional, only once the currency endpoint path is confirmed:
# ULTRA_CURRENCY_PATH=/currency
```

Confirm the real base URL/prefix against the Ultra docs/Postman (it may need an
`/api` suffix). Set a current USD→MDL rate.

- [ ] **Step 2: Dry run (no writes, no Neon branch needed)**

Run: `pnpm import:ultra --dry-run`
Expected: auth succeeds, product count prints, report shows
`requesturi API folosite` is small (≈ `ceil(N/1000) + 1..2`), `erori: 0`.
If auth fails, fix `ULTRA_API_*`. If `/product` 404s, fix `ULTRA_API_BASE_URL`.

- [ ] **Step 3: Create a Neon test branch and point DATABASE_URL at it**

Use the Neon MCP to create a branch of the production database (e.g.
`ultra-import-test`) and get its pooled connection string. Temporarily set
`DATABASE_URL` to that branch in `.env.local` (keep the prod value handy).

- [ ] **Step 4: Live import against the test branch**

Run: `pnpm import:ultra`
Expected: report shows `create > 0`, `erori` low/zero, request count under
budget.

- [ ] **Step 5: Inspect the test-branch data (Neon MCP)**

Run SQL on the test branch to verify:
- `select count(*) from variante_produse where este_activa = false;` grew.
- A few sample products have a brand, category, a `standard` price in MDL, and a
  stock ledger row with `motiv = 'import'`.
- No duplicate `sku` values:
  `select sku, count(*) from variante_produse group by sku having count(*) > 1;`
  returns no rows.

- [ ] **Step 6: Re-run to confirm idempotency (test branch)**

Run: `pnpm import:ultra` again.
Expected: report is almost all `actualizate`, `create` ≈ 0, and the duplicate-sku
query still returns nothing.

- [ ] **Step 7: Go to production**

Restore `DATABASE_URL` to production in `.env.local`. Run:
`pnpm import:ultra`
Expected: products imported as draft. Verify in the admin dashboard that the new
variants appear inactive with prices/stock, then the admin activates them after
adding images.

- [ ] **Step 8 (optional): delete the Neon test branch**

Use the Neon MCP to delete the `ultra-import-test` branch once satisfied.

---

## Self-review notes (addressed)

- **Spec coverage:** one-time bulk (Task 4 loop), draft/inactive (Task 3
  `esteActiva:false`), idempotent by sku (Task 3 match), match-or-create
  brand/category (Task 3), USD→MDL (Task 1 `convertUsdToMdl`), 1000-req budget
  (Task 2 list-only + request count, surfaced in Task 4 report), env-only
  secrets (Task 4/5), dry-run + Neon branch (Task 4 flag, Task 5), pure-mapping
  unit tests (Task 1). No attributes/images by design.
- **Type consistency:** `UltraProduct`/`MappedProduct` defined in Task 1 and
  consumed unchanged in Tasks 2–4; `upsertDraftProduct(mapped)` and
  `mapUltraProduct(product, rate)` signatures match call sites.
- **Budget safety:** only `/auth/token` + paginated `/product` (+ optional
  currency) are ever called; `requestCount` is printed every run.
```
