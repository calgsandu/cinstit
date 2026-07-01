import test from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORY_INITIAL_PRIORITY_PRODUCT_COUNT,
  shouldPrioritizeCategoryProductCard,
} from "@/features/catalog/product-card-priority";

test("category listing prioritizes only the first visible product row", () => {
  assert.equal(CATEGORY_INITIAL_PRIORITY_PRODUCT_COUNT, 4);

  for (let index = 0; index < CATEGORY_INITIAL_PRIORITY_PRODUCT_COUNT; index += 1) {
    assert.equal(shouldPrioritizeCategoryProductCard(index), true);
  }

  assert.equal(
    shouldPrioritizeCategoryProductCard(CATEGORY_INITIAL_PRIORITY_PRODUCT_COUNT),
    false,
  );
});
