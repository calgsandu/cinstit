import test from "node:test";
import assert from "node:assert/strict";
import { extractNexSpecBlock } from "@/features/catalog/nex-spec-block";

const emojiHeading = [
  "Bicicleta THUNDER MICRUS",
  "",
  "🛠️ Specificații tehnice:",
  "",
  "• Greutate produs: 16 kg",
  "• Dimensiuni: 80 × 50,5 × 119 cm",
  "",
  "💡 De ce sa alegi MICRUS?",
  "",
  "Este o solutie completa.",
].join("\n");

test("lifts an emoji-prefixed spec block out of the copy", () => {
  const { pairs, cleaned, heading } = extractNexSpecBlock(emojiHeading);

  assert.equal(heading, "🛠️ Specificații tehnice:");
  assert.deepEqual(pairs, [
    { label: "Greutate produs", value: "16 kg" },
    { label: "Dimensiuni", value: "80 × 50,5 × 119 cm" },
  ]);
  assert.equal(
    cleaned,
    "Bicicleta THUNDER MICRUS\n\n💡 De ce sa alegi MICRUS?\n\nEste o solutie completa.",
  );
});

test("matches the diacritic-free heading the old stripper missed", () => {
  const text = [
    "Manusi Rockbros.",
    "",
    "Specificatii pe scurt:",
    "• Culoare: Maro/Negru",
    "• Material: Microfibra",
    "",
    "Continut pachet: 1 x Pereche.",
  ].join("\n");

  const { pairs, cleaned } = extractNexSpecBlock(text);
  assert.deepEqual(pairs.map((p) => p.label), ["Culoare", "Material"]);
  assert.equal(cleaned, "Manusi Rockbros.\n\nContinut pachet: 1 x Pereche.");
});

test("drops the internal product code instead of storing it", () => {
  const text = [
    "Specificatii pe scurt:",
    "• Cod Produs: 16310005/NX-00001990",
    "• Culoare: Maro",
    "• Material: Microfibra",
  ].join("\n");

  const { pairs, cleaned } = extractNexSpecBlock(text);
  assert.deepEqual(pairs.map((p) => p.label), ["Culoare", "Material"]);
  assert.equal(cleaned, "");
});

test("removes a stray product code even with no spec block", () => {
  const text = "Descriere.\n• Cod Produs: NX-1\n• Beneficiu real fara valoare";
  const { pairs, cleaned } = extractNexSpecBlock(text);
  assert.deepEqual(pairs, []);
  assert.equal(cleaned, "Descriere.\n• Beneficiu real fara valoare");
});

test("leaves a benefits list alone when its bullets are not pairs", () => {
  const text = [
    "Specificatii tehnice:",
    "• Antrenament complet cardio si forta",
    "• Functionare silentioasa",
  ].join("\n");

  const { pairs, cleaned } = extractNexSpecBlock(text);
  assert.deepEqual(pairs, []);
  assert.equal(cleaned, text);
});

test("ignores a single-pair block", () => {
  const text = "Specificatii:\n• Culoare: Rosu";
  const { pairs, cleaned } = extractNexSpecBlock(text);
  assert.deepEqual(pairs, []);
  assert.equal(cleaned, text);
});

test("leaves a description with no spec heading untouched", () => {
  const text = "Un ventilator portabil.\n\n• Autonomie mare\n• Baterie 3600mAh";
  const { pairs, cleaned } = extractNexSpecBlock(text);
  assert.deepEqual(pairs, []);
  assert.equal(cleaned, text);
});
