// NexDistribution ships most specifications as a bulleted block inside
// produse.descriere instead of as structured attributes: on the live catalogue
// 291 of 376 descriptions carry `Label: value` pairs, and 200 of those render a
// "Specificațiile nu sunt disponibile" card while listing the specs above it.
//
// This lifts that block back out. It works on raw lines rather than on parsed
// blocks so everything it does not touch survives byte for byte.

export type SpecPair = { label: string; value: string };

export type SpecExtraction = {
  pairs: SpecPair[];
  cleaned: string;
  /** Heading the block was found under, for the dry-run report. */
  heading: string | null;
};

const BULLET = /^[•▪‣·]\s*/;

// Every spelling in the catalogue: with and without diacritics, and prefixed by
// one of five different emoji. The old stripper matched the literal string
// "\n\nSpecificații", which missed all 70 "Specificatii pe scurt:" rows and
// every emoji-prefixed one.
const SPEC_HEADING = /specifica[țt]ii/i;
const HEADING_MAX_LENGTH = 60;

// A label long enough to be a sentence is prose, not a spec.
const PAIR = /^(.{2,45}?):\s*(\S.*)$/;

// Internal codes the supplier leaves in the copy — 59 descriptions print the
// shop's own SKU to the customer.
const INTERNAL_LABEL = /^cod(ul)?\s*(produs|articol|ean|bare)?$/i;

// Fewer than this and the "block" is more likely a stray colon in prose.
const MIN_PAIRS = 2;

function isSpecHeading(line: string): boolean {
  return (
    line.endsWith(":") &&
    line.length <= HEADING_MAX_LENGTH &&
    SPEC_HEADING.test(line)
  );
}

function parsePair(item: string): SpecPair | null {
  const match = PAIR.exec(item);
  if (!match) return null;
  const label = match[1].trim();
  const value = match[2].trim();
  if (!label || !value) return null;
  return { label, value };
}

export function extractNexSpecBlock(text: string): SpecExtraction {
  const lines = text.split("\n");
  const headingIndex = lines.findIndex((line) => isSpecHeading(line.trim()));

  let pairs: SpecPair[] = [];
  let removeFrom = -1;
  let removeTo = -1;
  let heading: string | null = null;

  if (headingIndex >= 0) {
    let index = headingIndex + 1;
    while (index < lines.length && !lines[index].trim()) index += 1;

    const items: string[] = [];
    while (index < lines.length) {
      const line = lines[index].trim();
      if (!line || !BULLET.test(line)) break;
      items.push(line.replace(BULLET, "").trim());
      index += 1;
    }

    const parsed = items.map(parsePair);
    // All-or-nothing: a block where some bullets are prose is not a spec table,
    // and removing it would drop copy the customer should still read.
    if (items.length >= MIN_PAIRS && parsed.every((pair) => pair !== null)) {
      pairs = (parsed as SpecPair[]).filter(
        (pair) => !INTERNAL_LABEL.test(pair.label),
      );
      heading = lines[headingIndex].trim();
      removeFrom = headingIndex;
      removeTo = index - 1;
    }
  }

  const kept: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (removeFrom >= 0 && index >= removeFrom && index <= removeTo) continue;
    const line = lines[index];
    // Internal codes are dropped wherever they appear, block or no block.
    const asItem = line.trim().replace(BULLET, "").trim();
    const pair = BULLET.test(line.trim()) ? parsePair(asItem) : null;
    if (pair && INTERNAL_LABEL.test(pair.label)) continue;
    kept.push(line);
  }

  const cleaned = kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { pairs, cleaned, heading };
}
