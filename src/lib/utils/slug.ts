const SLUG_CHAR_MAP: Record<string, string> = {
  ă: "a",
  â: "a",
  î: "i",
  ș: "s",
  ş: "s",
  ț: "t",
  ţ: "t",
  Ă: "a",
  Â: "a",
  Î: "i",
  Ș: "s",
  Ş: "s",
  Ț: "t",
  Ţ: "t",
};

const transliterateSlugText = (text: string) =>
  Array.from(text)
    .map((char) => SLUG_CHAR_MAP[char] ?? char)
    .join("");

export const generateSlug = (text: string) =>
  transliterateSlugText(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

export const normalizeSlugInput = (text: string) => generateSlug(text);
