import assert from "node:assert/strict";
import test from "node:test";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";

test("catalog image props bypass Next optimization for supplier webp product images", () => {
  const source =
    "https://cdn-ultra.esempla.com/storage/webp/391d80f3-e6d4-4369-a099-792819ecf93d.webp";

  assert.deepEqual(getCatalogImageProps(source, "productCard"), {
    src: source,
    unoptimized: true,
  });
});

test("catalog image props keep Next optimization for unknown remote images", () => {
  const source = "https://example.com/products/item.png";

  assert.deepEqual(getCatalogImageProps(source, "productCard"), {
    src: source,
    unoptimized: false,
  });
});
