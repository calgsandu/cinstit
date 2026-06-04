import assert from "node:assert/strict";
import test from "node:test";
import {
  isImageFile,
  createVariantImage,
  copyImagesFrom,
} from "../../src/features/admin-products/image-manager-helpers";

test("isImageFile accepts image mime types", () => {
  assert.equal(isImageFile({ type: "image/png" }), true);
  assert.equal(isImageFile({ type: "image/jpeg" }), true);
  assert.equal(isImageFile({ type: "image/webp" }), true);
});

test("isImageFile rejects non-image types", () => {
  assert.equal(isImageFile({ type: "application/pdf" }), false);
  assert.equal(isImageFile({ type: "" }), false);
  assert.equal(isImageFile({ type: "text/plain" }), false);
});

test("createVariantImage builds an image with a fresh id", () => {
  let n = 0;
  const makeId = () => `id-${++n}`;
  const image = createVariantImage(
    { url: "https://x/a.png", alt: "a", isPrimary: true },
    makeId,
  );
  assert.equal(image.id, "id-1");
  assert.equal(image.url, "https://x/a.png");
  assert.equal(image.alt, "a");
  assert.equal(image.isPrimary, true);
});

test("copyImagesFrom copies urls/alts with new ids, primary only when empty", () => {
  let n = 0;
  const makeId = () => `new-${++n}`;
  const source = [
    { url: "u1", alt: "a1" },
    { url: "u2", alt: "a2" },
  ];

  const intoEmpty = copyImagesFrom(source, {
    existingCount: 0,
    makeId,
    makeAlt: (i) => `alt-${i}`,
  });
  assert.deepEqual(
    intoEmpty.map((i) => [i.id, i.url, i.isPrimary]),
    [
      ["new-1", "u1", true],
      ["new-2", "u2", false],
    ],
  );

  const intoNonEmpty = copyImagesFrom(source, {
    existingCount: 3,
    makeId,
    makeAlt: (i) => `alt-${i}`,
  });
  assert.equal(intoNonEmpty.every((i) => i.isPrimary === false), true);
});

test("copyImagesFrom falls back to generated alt when source alt is empty", () => {
  const out = copyImagesFrom(
    [{ url: "u1", alt: "" }],
    { existingCount: 0, makeId: () => "x", makeAlt: (i) => `gen-${i}` },
  );
  assert.equal(out[0].alt, "gen-1");
});
