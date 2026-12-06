import test from "node:test";
import assert from "node:assert/strict";
import { buildVariantSelectors, type VariantSelectorRow } from "@/features/catalog/variant-selectors";

// iPhone 12 din live: negru exista doar pe 256 GB.
const combos: Array<[string, string]> = [
  ["alb", "128"], ["rosu", "128"], ["violet", "128"],
  ["alb", "256"], ["negru", "256"],
  ["albastru", "64"], ["rosu", "64"],
];
const rows: VariantSelectorRow[] = combos.flatMap(([color, gb]) => {
  const variantSlug = `iphone-12-${gb}-${color}`;
  return [
    { variantSlug, attributeName: "Culoare", attributeSlug: "culoare", attributeType: "color", attributeIsSelector: true, valueLabel: color, value: color },
    { variantSlug, attributeName: "Memorie internă{GB}", attributeSlug: "memorie", attributeType: "number", attributeIsSelector: true, valueLabel: gb, value: gb },
  ];
});

const groupsFor = (slug: string) => {
  const [color, memory] = buildVariantSelectors(rows, slug);
  return { color, memory };
};

test("colour comes first and always lists every colour", () => {
  const { color } = groupsFor("iphone-12-256-negru");
  assert.equal(color.attributeSlug, "culoare");
  assert.deepEqual(color.options.map((o) => o.value).sort(), ["alb", "albastru", "negru", "rosu", "violet"]);
});

test("memory only lists what exists in the chosen colour", () => {
  assert.deepEqual(groupsFor("iphone-12-256-negru").memory.options.map((o) => o.value), ["256"]);
  assert.deepEqual(groupsFor("iphone-12-128-rosu").memory.options.map((o) => o.value).sort(), ["128", "64"]);
});

test("picking a memory never changes the colour", () => {
  for (const option of groupsFor("iphone-12-128-alb").memory.options) {
    assert.match(option.variantSlug, /-alb$/);
  }
});

test("switching colour keeps the memory when that combination exists", () => {
  const { color } = groupsFor("iphone-12-128-alb");
  const link = (value: string) => color.options.find((o) => o.value === value)?.variantSlug;
  assert.equal(link("rosu"), "iphone-12-128-rosu");
  assert.equal(link("negru"), "iphone-12-256-negru");
  assert.equal(color.options.find((o) => o.isCurrent)?.value, "alb");
});

test("memory values that look like hex (128, 256) get no colour swatch", () => {
  const { memory } = groupsFor("iphone-12-256-alb");
  assert.ok(memory.options.every((o) => o.hex === undefined));
});

test("colours sharing a fallback hex stay separate options", () => {
  const shared: VariantSelectorRow[] = ["Menta", "Gri"].map((label) => ({
    variantSlug: `rucsac-${label.toLowerCase()}`,
    attributeName: "Culoare",
    attributeSlug: "culoare",
    attributeType: "color",
    attributeIsSelector: true,
    valueLabel: label,
    value: "#9A9A9A",
  }));
  const [color] = buildVariantSelectors(shared, "rucsac-gri");
  assert.deepEqual(color.options.map((o) => o.label).sort(), ["Gri", "Menta"]);
  assert.equal(color.options.find((o) => o.isCurrent)?.label, "Gri");
});

test("memory options are listed smallest first", () => {
  const sizes = ["512", "1024", "256", "2048"];
  const memRows: VariantSelectorRow[] = sizes.map((gb) => ({
    variantSlug: `iphone-${gb}`,
    attributeName: "Memorie internă{GB}",
    attributeSlug: "memorie",
    attributeType: "number",
    attributeIsSelector: true,
    valueLabel: gb,
    value: gb,
  }));
  const [memory] = buildVariantSelectors(memRows, "iphone-512");
  assert.deepEqual(memory.options.map((o) => o.value), ["256", "512", "1024", "2048"]);
});

test("same value written with and without a space is one option, not a selector", () => {
  // iPad Pro 11 (2025) din live: RAM „12GB" pe o varianta, „12 GB" pe restul.
  const ipad: VariantSelectorRow[] = [
    ["ipad-256-negru", "negru", "12 GB", "256"],
    ["ipad-512-negru", "negru", "12GB", "512"],
    ["ipad-256-argintiu", "argintiu", "12 GB", "256"],
  ].flatMap(([variantSlug, color, ram, gb]) => [
    { variantSlug, attributeName: "Culoare", attributeSlug: "culoare", attributeType: "color" as const, attributeIsSelector: true, valueLabel: color, value: color },
    { variantSlug, attributeName: "Memoria RAM", attributeSlug: "ram", attributeType: "text" as const, attributeIsSelector: true, valueLabel: ram, value: ram },
    { variantSlug, attributeName: "Memorie internă{GB}", attributeSlug: "memorie", attributeType: "number" as const, attributeIsSelector: true, valueLabel: gb, value: gb },
  ]);
  const groups = buildVariantSelectors(ipad, "ipad-256-negru");
  assert.deepEqual(groups.map((g) => g.attributeSlug), ["culoare", "memorie"]);
  assert.deepEqual(groups[1].options.map((o) => o.value), ["256", "512"]);
});
