import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryQueryHref,
  parseCategoryQueryState,
} from "@/features/catalog/category-query-state";

test("category query state applies safe defaults", () => {
  assert.deepEqual(parseCategoryQueryState({}), {
    page: 1,
    sort: "recommended",
    subcategories: [],
    brands: [],
    onlyNew: false,
    onlyTop: false,
    onlyDiscounted: false,
    minPrice: undefined,
    maxPrice: undefined,
    attributeValues: {},
    attributeRanges: {},
  });
});

test("category query state parses repeated filters and rejects invalid values", () => {
  assert.deepEqual(
    parseCategoryQueryState({
      page: "3",
      sort: "price-desc",
      sub: ["laptopuri", "monitoare", ""],
      brand: ["Lenovo", "ASUS", "Lenovo"],
      new: "1",
      top: "false",
      discount: "true",
      minPrice: "100",
      maxPrice: "9000",
      attr: ["12:44", "12:45", "bad", "-1:3"],
      range: ["8:10:20", "bad", "9:30:10"],
    }),
    {
      page: 3,
      sort: "price-desc",
      subcategories: ["laptopuri", "monitoare"],
      brands: ["Lenovo", "ASUS"],
      onlyNew: true,
      onlyTop: false,
      onlyDiscounted: true,
      minPrice: 100,
      maxPrice: 9000,
      attributeValues: { "12": ["44", "45"] },
      attributeRanges: { "8": { min: 10, max: 20 } },
    },
  );
});

test("category query href serializes filters and omits defaults", () => {
  const href = buildCategoryQueryHref("computer", {
    ...parseCategoryQueryState({}),
    page: 2,
    sort: "newest",
    subcategories: ["laptopuri"],
    brands: ["ASUS"],
    onlyTop: true,
    minPrice: 500,
    attributeValues: { "12": ["44", "45"] },
  });

  assert.equal(
    href,
    "/categorie/computer?page=2&sort=newest&sub=laptopuri&brand=ASUS&top=1&minPrice=500&attr=12%3A44&attr=12%3A45",
  );
});
