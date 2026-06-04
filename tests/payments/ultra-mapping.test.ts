import assert from "node:assert/strict";
import test from "node:test";
import {
  convertUsdToMdl,
  pickRo,
  mapUltraProduct,
  type UltraProduct,
} from "../../src/features/admin-products/import/ultra-mapping";

const baseProduct: UltraProduct = {
  ultra_code: "134984",
  ultra_uuid: "uuid-1",
  product_name: '{"ro":"Detergent covoare","ru":"Сред","en":"Carpet cleaner"}',
  description_by_language: { romanian: "Agent de curatare", russian: "x", english: "y" },
  quantity: 6,
  image_urls: ["https://cdn-ultra.esempla.com/a.webp", " ", "https://cdn-ultra.esempla.com/b.webp"],
  brand: { name: "Karcher" },
  category: {
    name: { ro: "Accesorii pentru electrocasnice", ru: "x", en: "Accessories" },
    hierarchy: [
      { name: { ro: "Electrocasnice", en: "Home Appliances" } },
      { name: { ro: "Aparate ingrijire", en: "Care" } },
      { name: { ro: "Accesorii pentru electrocasnice", en: "Accessories" } },
    ],
  },
  user_price: { amount: 7, currency: { name: "USD", rate: 17.48 }, price_type: "s" },
};

test("convertUsdToMdl multiplies and rounds to 2 decimals", () => {
  assert.equal(convertUsdToMdl(100, 17.5), 1750);
  assert.equal(convertUsdToMdl(10.5, 17.5), 183.75);
  assert.equal(convertUsdToMdl(0, 17.5), 0);
  assert.equal(convertUsdToMdl(-5, 17.5), 0);
});

test("pickRo handles JSON strings, locale objects, and plain strings", () => {
  assert.equal(pickRo('{"ro":"Nume","ru":"X","en":"Name"}'), "Nume");
  assert.equal(pickRo({ ro: "Nume", ru: "X" }), "Nume");
  assert.equal(pickRo({ ru: "Only RU", en: "EN" }), "Only RU");
  assert.equal(pickRo("Plain"), "Plain");
  assert.equal(pickRo(""), null);
  assert.equal(pickRo(null), null);
  assert.equal(pickRo("{not valid json"), "{not valid json");
});

test("mapUltraProduct maps the real Ultra shape", () => {
  const mapped = mapUltraProduct(baseProduct, 17.5);
  assert.equal(mapped.ultraCode, "134984");
  assert.equal(mapped.productName, "Detergent covoare");
  assert.equal(mapped.productSlug, "detergent-covoare");
  assert.equal(mapped.description, "Agent de curatare");
  assert.equal(mapped.brandName, "Karcher");
  assert.equal(mapped.brandSlug, "karcher");
  assert.equal(mapped.topCategoryName, "Electrocasnice");
  assert.equal(mapped.subCategoryName, "Accesorii pentru electrocasnice");
  assert.equal(mapped.quantity, 6);
  // per-product rate 17.48 used, not the fallback 17.5: 7 * 17.48 = 122.36
  assert.equal(mapped.priceMdl, 122.36);
  assert.deepEqual(mapped.imageUrls, [
    "https://cdn-ultra.esempla.com/a.webp",
    "https://cdn-ultra.esempla.com/b.webp",
  ]);
});

test("mapUltraProduct: no subcategory when leaf equals top", () => {
  const mapped = mapUltraProduct(
    {
      ...baseProduct,
      category: {
        name: { ro: "Electrocasnice" },
        hierarchy: [{ name: { ro: "Electrocasnice" } }],
      },
    },
    17.5,
  );
  assert.equal(mapped.topCategoryName, "Electrocasnice");
  assert.equal(mapped.subCategoryName, null);
});

test("mapUltraProduct falls back to fallbackRate when per-product rate missing", () => {
  const mapped = mapUltraProduct(
    { ...baseProduct, user_price: { amount: 10, currency: null, price_type: "s" } },
    17.5,
  );
  assert.equal(mapped.priceMdl, 175);
});

test("mapUltraProduct tolerates missing brand/category/images/quantity", () => {
  const mapped = mapUltraProduct(
    {
      ultra_code: "X1",
      product_name: "Plain Name",
      brand: null,
      category: null,
      quantity: -5,
      user_price: null,
    },
    17.5,
  );
  assert.equal(mapped.brandName, null);
  assert.equal(mapped.topCategoryName, null);
  assert.equal(mapped.subCategoryName, null);
  assert.equal(mapped.quantity, 0);
  assert.equal(mapped.priceMdl, 0);
  assert.deepEqual(mapped.imageUrls, []);
  assert.equal(mapped.description, null);
});

test("mapUltraProduct throws when ultra_code or name is missing", () => {
  assert.throws(() => mapUltraProduct({ ...baseProduct, ultra_code: "" }, 17.5));
  assert.throws(() =>
    mapUltraProduct({ ...baseProduct, product_name: "   " }, 17.5),
  );
});
