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
const categoryPageServerSource = fs.readFileSync(
  path.join(projectRoot, "src/features/catalog/server/category-page.ts"),
  "utf8",
);

test("broad category sidebar can hide detailed attributes while keeping high-level filters", () => {
  assert.match(filterSidebarSource, /showAttributeFilters\?: boolean/);
  assert.match(filterSidebarSource, /showAttributeFilters = true/);
  assert.match(filterSidebarSource, /\{showAttributeFilters && availableAttributes\.map/);
  assert.match(categoryClientSource, /const showDetailedAttributeFilters =/);
  assert.match(categoryClientSource, /showAttributeFilters=\{showDetailedAttributeFilters\}/);
});

test("broad category server data skips detailed attribute metadata", () => {
  assert.match(
    categoryPageServerSource,
    /const hasSelectedSubcategory = selectedSubcategories\.length > 0/,
  );
  assert.match(
    categoryPageServerSource,
    /const shouldLoadAttributeFilters =\s+hasSelectedSubcategory && linkedAttributeIds\.length > 0/,
  );
  assert.match(categoryPageServerSource, /attributeValues: hasSelectedSubcategory/);
  assert.match(categoryPageServerSource, /attributeRanges: hasSelectedSubcategory/);
});
