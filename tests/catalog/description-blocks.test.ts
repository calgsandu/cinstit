import test from "node:test";
import assert from "node:assert/strict";
import { parseDescriptionBlocks } from "@/features/catalog/description-blocks";

test("keeps a short Ultra description as one paragraph with its own breaks", () => {
  assert.deepEqual(parseDescriptionBlocks("Primul rand\nAl doilea rand"), [
    { kind: "paragraph", text: "Primul rand\nAl doilea rand" },
  ]);
});

test("splits a Nex document into lede, heading and list", () => {
  const text = [
    "Bicicleta THUNDER MICRUS",
    "",
    "Alegerea ideala pentru antrenament acasa.",
    "",
    "🛠️ Specificatii tehnice:",
    "",
    "• Greutate produs: 16 kg",
    "• Dimensiuni: 80 × 50,5 × 119 cm",
  ].join("\n");

  assert.deepEqual(parseDescriptionBlocks(text), [
    { kind: "paragraph", text: "Bicicleta THUNDER MICRUS" },
    { kind: "paragraph", text: "Alegerea ideala pentru antrenament acasa." },
    { kind: "heading", text: "🛠️ Specificatii tehnice" },
    {
      kind: "list",
      items: ["Greutate produs: 16 kg", "Dimensiuni: 80 × 50,5 × 119 cm"],
    },
  ]);
});

test("a bullet closes the paragraph above it even without a blank line", () => {
  assert.deepEqual(
    parseDescriptionBlocks("Avantaje\n• Primul\n• Al doilea\nCoada."),
    [
      { kind: "paragraph", text: "Avantaje" },
      { kind: "list", items: ["Primul", "Al doilea"] },
      { kind: "paragraph", text: "Coada." },
    ],
  );
});

test("a long colon-terminated sentence stays a paragraph", () => {
  const sentence =
    "Produsul acesta este potrivit pentru toate situatiile in care ai nevoie de racorire rapida si eficienta:";
  assert.deepEqual(parseDescriptionBlocks(sentence), [
    { kind: "paragraph", text: sentence },
  ]);
});

test("drops empty bullets and normalises the marker away", () => {
  assert.deepEqual(parseDescriptionBlocks("• \n▪ Are text\n·  Si acesta"), [
    { kind: "list", items: ["Are text", "Si acesta"] },
  ]);
});
