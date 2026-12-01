// Ultra sends the short description as one line of glued specs:
// "Diagonala ecranului: 6,7 " Rezoluția ecranului: 2796 x 1290 Chipset: A18".
// Split it back into "Key: value" lines so the page can show a spec list.
// Keys are matched first against our own attribute names (they come from the
// same feed), then a capitalised-word heuristic catches keys we don't store.
// ponytail: heuristic misses keys like "Bluetooth" glued to a value; those
// stay inside the previous line, which still reads fine.

const U = "A-ZĂÂÎȘŞȚŢ";
const L = "a-zăâîșşțţéè";
const GUESSED_KEY = new RegExp(`\\s(?=[${U}][${L}0-9-]+(?: [${L}0-9()/.,-]+){0,4}: )`, "g");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function knownKeysPattern(keys: string[]): RegExp {
  // Case-sensitive on purpose: "Tip de baterie" must not split at "baterie".
  const clean = [...new Set(keys.map((k) => k.replace(/\s*\{.*?\}/g, "").trim()))]
    .map((k) => k.charAt(0).toUpperCase() + k.slice(1))
    .filter((k) => k.length > 2)
    .sort((a, b) => b.length - a.length)
    .map(escape);
  return new RegExp(`(?:^|\\s)(?=(?:${clean.join("|")}): )`, "g");
}

function cutAt(text: string, pattern: RegExp): string[] {
  const starts = [0];
  for (const m of text.matchAll(pattern)) {
    const at = m.index! + (m[0].length > 0 ? 1 : 0);
    if (at > 0 && at < text.length) starts.push(at);
  }
  return starts.map((s, i) => text.slice(s, starts[i + 1]).trim()).filter(Boolean);
}

/** Returns the text unchanged unless it is a single-line run of 3+ specs. */
export function splitSpecRun(text: string, known: RegExp): string {
  if (text.includes("\n") || text.split(": ").length < 4) return text;
  const run = text.replace(/\s+:\s/g, ": ").replace(/^[,\s]+/, "");
  const lines: string[] = [];
  for (const part of cutAt(run, known).flatMap((p) =>
    p.split(": ").length > 2 ? cutAt(p, GUESSED_KEY) : [p],
  )) {
    // A piece without a colon is the tail of the previous value ("Model/Număr").
    if (!part.includes(": ") && lines.length > 0) lines[lines.length - 1] += ` ${part}`;
    else lines.push(part);
  }
  return lines.length >= 3 && lines.every((l) => l.includes(": ")) ? lines.join("\n") : text;
}
