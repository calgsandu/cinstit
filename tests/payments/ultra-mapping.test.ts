import assert from "node:assert/strict";
import test from "node:test";
import {
  convertUsdToMdl,
  pickRo,
  mapUltraProduct,
  extractAttributes,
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
  fixed_price: { amount: 200, currency: { name: "MDL", rate: 1 } },
  promo_b2b: { amount: 150, currency: { name: "MDL", rate: 1 } },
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
  // Standard price = fixed_price (MDL, rate 1); cost = user_price. promo_b2b unused.
  assert.equal(mapped.priceMdl, 200);
  assert.equal(mapped.costMdl, 122.36); // 7 * 17.48
  assert.equal(mapped.active, true); // has a retail price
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

test("mapUltraProduct: no fixed_price -> price 0 and stays draft", () => {
  const mapped = mapUltraProduct(
    { ...baseProduct, fixed_price: null },
    17.5,
  );
  assert.equal(mapped.priceMdl, 0);
  assert.equal(mapped.active, false);
  assert.equal(mapped.costMdl, 122.36); // cost still computed from user_price
});

test("mapUltraProduct: USD fixed_price is converted with its rate", () => {
  const mapped = mapUltraProduct(
    { ...baseProduct, fixed_price: { amount: 10, currency: { name: "USD", rate: 17.5 } } },
    17.5,
  );
  assert.equal(mapped.priceMdl, 175); // 10 * 17.5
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
  assert.equal(mapped.costMdl, 0);
  assert.equal(mapped.active, false);
  assert.deepEqual(mapped.imageUrls, []);
  assert.equal(mapped.description, null);
});

test("mapUltraProduct throws when ultra_code or name is missing", () => {
  assert.throws(() => mapUltraProduct({ ...baseProduct, ultra_code: "" }, 17.5));
  assert.throws(() =>
    mapUltraProduct({ ...baseProduct, product_name: "   " }, 17.5),
  );
});

test("extractAttributes flattens property_groups (RO), prefers value_name", () => {
  const attrs = extractAttributes({
    ...baseProduct,
    property_groups: [
      {
        group_name: { ro: "Display" },
        properties: [
          {
            property_name: '{"ro":"Tip","ru":"Тип","en":"Type"}',
            property_type: "string",
            value: { ro: "LED", ru: "x" },
            value_name: "LED SMART TV",
          },
          {
            property_name: { ro: "Culoare" },
            value: { ro: "Negru" },
          },
          // Duplicate attribute name: first occurrence wins.
          {
            property_name: { ro: "Tip" },
            value: { ro: "Altul" },
          },
          // No value: skipped.
          { property_name: { ro: "Gol" }, value: null },
        ],
      },
    ],
  });
  assert.equal(attrs.length, 2);
  assert.deepEqual(attrs[0], {
    attrName: "Tip",
    attrSlug: "tip",
    tipValoare: "text",
    valueLabel: "LED SMART TV", // value_name preferred over value
    valueSlug: "led-smart-tv",
  });
  assert.equal(attrs[1].attrName, "Culoare");
  assert.equal(attrs[1].tipValoare, "color"); // Culoare -> color
  assert.equal(attrs[1].valueLabel, "Negru");
});

test("extractAttributes returns [] when no property_groups", () => {
  assert.deepEqual(extractAttributes({ ...baseProduct, property_groups: null }), []);
});
