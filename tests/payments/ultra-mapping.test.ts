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
  assert.equal(convertUsdToMdl(10.5, 17.5), 183.75);
  assert.equal(convertUsdToMdl(1.111, 10), 11.11);
  assert.equal(convertUsdToMdl(0, 17.5), 0);
  assert.equal(convertUsdToMdl(-5, 17.5), 0);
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
