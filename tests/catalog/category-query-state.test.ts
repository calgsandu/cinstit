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
    "/categorie/computer/laptopuri?page=2&sort=newest&brand=ASUS&top=1&minPrice=500&attr=12%3A44&attr=12%3A45",
  );
});

test("category query href keeps several subcategories as a filter on the category", () => {
  assert.equal(
    buildCategoryQueryHref("computer", {
      ...parseCategoryQueryState({}),
      subcategories: ["laptopuri", "monitoare"],
    }),
    "/categorie/computer?sub=laptopuri&sub=monitoare",
  );
});

test("category query state caps attacker-controlled query amplification", () => {
  const parsed = parseCategoryQueryState({
    page: "999999999",
    sub: Array.from({ length: 50 }, (_, index) => `sub-${index}`),
    brand: Array.from({ length: 50 }, (_, index) => `brand-${index}`),
    attr: Array.from({ length: 500 }, (_, index) => `${index + 1}:${index + 1}`),
    range: Array.from({ length: 50 }, (_, index) => `${index + 1}:0:100`),
  });

  assert.equal(parsed.page, 1000);
  assert.equal(parsed.subcategories.length, 20);
  assert.equal(parsed.brands.length, 20);
  assert.equal(Object.keys(parsed.attributeValues).length, 20);
  assert.equal(Object.keys(parsed.attributeRanges).length, 20);
});

test("category query state rejects oversized and out-of-range values", () => {
  const parsed = parseCategoryQueryState({
    sub: "x".repeat(300),
    brand: "y".repeat(300),
    minPrice: "10000000001",
    attr: ["2147483648:1", "1:2147483648"],
    range: ["2147483648:0:10", "1:0:10000000001"],
  });

  assert.deepEqual(parsed.subcategories, []);
  assert.deepEqual(parsed.brands, []);
  assert.equal(parsed.minPrice, undefined);
  assert.deepEqual(parsed.attributeValues, {});
  assert.deepEqual(parsed.attributeRanges, {});
});
