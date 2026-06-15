# Category Server Filtering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make category and subcategory pages query and serialize only the requested 24-product result window.

**Architecture:** Extract a tested URL-state module, move category querying into a focused server module, and adapt the existing client UI to navigate using URL state. PostgreSQL performs filtering, sorting, counting, and pagination; the browser renders the returned page.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Drizzle ORM, PostgreSQL/Neon, Node test runner

---

### Task 1: Category URL state

**Files:**
- Create: `src/features/catalog/category-query-state.ts`
- Create: `tests/catalog/category-query-state.test.ts`
- Modify: `tsconfig.game-tests.json`

- [ ] Write failing tests for defaults, repeated filters, invalid values, and URL generation.
- [ ] Run `pnpm test:game` and confirm the new tests fail because the module is missing.
- [ ] Implement `parseCategoryQueryState` and `buildCategoryQueryHref`.
- [ ] Run `pnpm test:game` and confirm all catalog query-state tests pass.

### Task 2: Server-side category query

**Files:**
- Create: `src/features/catalog/server/category-page.ts`
- Modify: `src/app/(site)/categorie/[slug]/page.tsx`
- Modify: `src/features/catalog/components/CategoryPageClient.tsx`

- [ ] Define the paginated category result contract with `products`, `totalProducts`, `page`, and `totalPages`.
- [ ] Move category database access from the route into `getCategoryPageData`.
- [ ] Apply validated category, subcategory, brand, state, price, attribute, sort, limit, and offset predicates in SQL.
- [ ] Load detailed product-card rows only for the selected 24 IDs.
- [ ] Return aggregated filter metadata instead of all category product attributes.
- [ ] Remove server-side wishlist loading from the route.

### Task 3: URL-driven category UI

**Files:**
- Modify: `src/features/catalog/components/CategoryPageClient.tsx`
- Modify: `src/features/catalog/components/FilterSidebar.tsx`
- Modify: `src/features/catalog/components/SortControls.tsx`

- [ ] Replace local filtering and sorting over `data.products` with the server result metadata.
- [ ] Translate filter changes into `router.push()` calls using `buildCategoryQueryHref`.
- [ ] Translate sort and pagination changes into URL navigation.
- [ ] Preserve the existing category layout and selected-filter controls.
- [ ] Show pending navigation state without blocking the current page.

### Task 4: Verification

**Files:**
- Modify only files required by verification failures.

- [ ] Run `pnpm test:game`.
- [ ] Run `pnpm exec tsc --noEmit`.
- [ ] Run `pnpm build`.
- [ ] Start the production server and measure `/categorie/computer`.
- [ ] Measure a `?sub=` category URL and confirm it no longer returns the full category payload.
- [ ] Review `git diff` for unrelated changes.
