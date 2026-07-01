# Category Filter Slimming Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Broad category pages retain useful high-level filters while avoiding detailed attribute filter loading until a subcategory is selected.

**Architecture:** Add an explicit sidebar capability flag for attribute filters and drive it from whether the category request has valid selected subcategories. Server data loading skips attribute links, definitions, and values for broad category requests, so the payload gets smaller instead of merely hiding UI.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Drizzle ORM, PostgreSQL, Node test runner.

## Global Constraints

- Broad category pages keep `Preț`, `Tip produs`, `Subcategorii`, and `Brand`.
- Broad category pages do not load or render detailed attribute filters.
- Subcategory requests keep the existing detailed attribute filters.
- Invalid attribute query values on broad categories are stripped from normalized URL state.

---

## File Structure

- `src/features/catalog/components/FilterSidebar.tsx`: add a prop that controls attribute section rendering.
- `src/features/catalog/components/CategoryPageClient.tsx`: decide when detailed attributes are enabled and pass the sidebar flag.
- `src/features/catalog/server/category-page.ts`: skip attribute metadata loading unless valid subcategories are selected.
- `tests/catalog/category-filter-visibility.test.ts`: assert the broad-category sidebar contract from source.

### Task 1: Sidebar Attribute Visibility

**Files:**
- Create: `tests/catalog/category-filter-visibility.test.ts`
- Modify: `src/features/catalog/components/FilterSidebar.tsx`
- Modify: `src/features/catalog/components/CategoryPageClient.tsx`

**Interfaces:**
- Produces: `FilterSidebarProps.showAttributeFilters?: boolean`
- Consumes: `CategoryPageInitialData.fixedSubcategorySlug` and `serverListing.query.subcategories`

- [ ] **Step 1: Write the failing test**

```ts
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const filterSidebarSource = fs.readFileSync(
  path.join(projectRoot, "src/features/catalog/components/FilterSidebar.tsx"),
  "utf8",
);
const categoryClientSource = fs.readFileSync(
  path.join(projectRoot, "src/features/catalog/components/CategoryPageClient.tsx"),
  "utf8",
);

test("broad category sidebar can hide detailed attributes while keeping high-level filters", () => {
  assert.match(filterSidebarSource, /showAttributeFilters\?: boolean/);
  assert.match(filterSidebarSource, /showAttributeFilters = true/);
  assert.match(filterSidebarSource, /\{showAttributeFilters && availableAttributes\.map/);
  assert.match(categoryClientSource, /const showDetailedAttributeFilters =/);
  assert.match(categoryClientSource, /showAttributeFilters=\{showDetailedAttributeFilters\}/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec tsc -p tsconfig.game-tests.json && node --require ./.tmp-tests/tests/helpers/register-aliases.js --test .tmp-tests/tests/catalog/category-filter-visibility.test.js`

Expected: FAIL because the new prop and call sites are absent.

- [ ] **Step 3: Implement minimal sidebar/client change**

Add optional `showAttributeFilters` to `FilterSidebarProps`, default it to
`true`, wrap the attribute section map with that flag, and pass a
`showDetailedAttributeFilters` boolean from both desktop and mobile sidebar
instances in `CategoryPageClient`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec tsc -p tsconfig.game-tests.json && node --require ./.tmp-tests/tests/helpers/register-aliases.js --test .tmp-tests/tests/catalog/category-filter-visibility.test.js`

Expected: PASS.

### Task 2: Server Attribute Loading Gate

**Files:**
- Modify: `src/features/catalog/server/category-page.ts`

**Interfaces:**
- Consumes: `selectedSubcategories: string[]`
- Produces: empty `attributes` and `attributesBySubcategory` for broad category requests

- [ ] **Step 1: Implement server gate**

In `getCategoryPageData`, compute `hasSelectedSubcategory = selectedSubcategories.length > 0`.
Only query `subcategoriiAtribute`, `atribute`, and `valoriAtribute` when this
flag is true. When false, use empty link/attribute/value arrays and strip
`attributeValues` and `attributeRanges` from `normalizedQuery`.

- [ ] **Step 2: Run focused tests**

Run: `pnpm test:game`

Expected: PASS for game and catalog tests.

- [ ] **Step 3: Run lint**

Run: `pnpm lint`

Expected: PASS.
