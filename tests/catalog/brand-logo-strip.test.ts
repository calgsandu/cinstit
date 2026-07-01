import test from "node:test";
import assert from "node:assert/strict";
import {
  BRAND_STRIP_IMAGE_LIMIT,
  BRAND_STRIP_MAX_ITEMS,
  getBrandLogoStripItems,
} from "@/features/catalog/brand-logo-strip";

const brand = (index: number) => ({
  name: `Brand ${index}`,
  logoUrl: `https://example.com/logo-${index}.png`,
});

test("brand logo strip limits rendered items and image requests", () => {
  const items = getBrandLogoStripItems(
    Array.from({ length: BRAND_STRIP_MAX_ITEMS + 10 }, (_, index) => brand(index)),
    [],
  );

  assert.equal(items.length, BRAND_STRIP_MAX_ITEMS);
  assert.equal(
    items.filter((item) => item.shouldRenderImage).length,
    BRAND_STRIP_IMAGE_LIMIT,
  );
  assert.deepEqual(
    items.slice(0, BRAND_STRIP_IMAGE_LIMIT).map((item) => item.shouldRenderImage),
    Array.from({ length: BRAND_STRIP_IMAGE_LIMIT }, () => true),
  );
  assert.equal(items[BRAND_STRIP_IMAGE_LIMIT].shouldRenderImage, false);
});

test("brand logo strip keeps active brands visible before applying the cap", () => {
  const activeBrand = brand(20);
  const items = getBrandLogoStripItems(
    Array.from({ length: BRAND_STRIP_MAX_ITEMS + 10 }, (_, index) => brand(index)),
    [activeBrand.name],
  );

  assert.equal(items[0].name, activeBrand.name);
});
