// Supplier descriptions arrive as one plain-text blob. Ultra's are a few short
// lines, but NexDistribution's are whole documents — a lede, section headings
// ending in a colon, and bullet lists, averaging 19 lines against Ultra's 6.
// Rendered as a single pre-line paragraph they read as an undifferentiated wall,
// so split them into blocks the page can style.

export type DescriptionBlock =
  | { kind: "heading"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "paragraph"; text: string }
  | { kind: "specs"; rows: [string, string][] };

// "Key: value" lines (Ultra's spec summary, see spec-run.ts) read best as a table.
const SPEC_LINE = /^([^:]{2,60}):\s+(\S.*)$/;

// The suppliers' own markers. Stripped because the list renders a real one.
const BULLET = /^[•▪‣·]\s*/;

// A colon-terminated line short enough to be a label rather than a sentence
// that happens to introduce something. Measured against the live catalogue:
// every real heading there is under 45 characters.
const HEADING_MAX_LENGTH = 60;

function isHeading(line: string): boolean {
  return line.endsWith(":") && line.length <= HEADING_MAX_LENGTH;
}

export function parseDescriptionBlocks(text: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  // Consecutive plain lines belong to one paragraph and keep their own breaks;
  // a blank line, a bullet or a heading closes it.
  let paragraph: string[] = [];
  let list: string[] | null = null;

  const flush = () => {
    if (paragraph.length >= 3 && paragraph.every((line) => SPEC_LINE.test(line))) {
      blocks.push({
        kind: "specs",
        rows: paragraph.map((line) => {
          const [, key, value] = line.match(SPEC_LINE)!;
          return [key, value];
        }),
      });
      paragraph = [];
    }
    if (paragraph.length > 0) {
      blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
      paragraph = [];
    }
    if (list) {
      blocks.push({ kind: "list", items: list });
      list = null;
    }
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();

    if (!line) {
      flush();
      continue;
    }

    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "").trim();
      if (!item) continue;
      if (paragraph.length > 0) {
        blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
        paragraph = [];
      }
      list = list ?? [];
      list.push(item);
      continue;
    }

    if (list) {
      blocks.push({ kind: "list", items: list });
      list = null;
    }

    if (isHeading(line)) {
      if (paragraph.length > 0) {
        blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
        paragraph = [];
      }
      blocks.push({ kind: "heading", text: line.replace(/:$/, "") });
      continue;
    }

    paragraph.push(line);
  }

  flush();
  return blocks;
}
