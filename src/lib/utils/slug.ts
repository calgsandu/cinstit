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

export const truncateSlug = (value: string, maxLength?: number) => {
  if (!maxLength || value.length <= maxLength) return value;

  const trimmed = value.slice(0, maxLength).replace(/-+$/g, "");
  return trimmed || value.slice(0, maxLength);
};

export const generateSlug = (text: string, maxLength?: number) =>
  truncateSlug(
    transliterateSlugText(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, ""),
    maxLength,
  );

export const normalizeSlugInput = (text: string, maxLength?: number) =>
  generateSlug(text, maxLength);
