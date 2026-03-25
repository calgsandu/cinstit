import type { Pret, TipPret } from "./types";
import { generateSlug as generateSharedSlug } from "@/lib/utils/slug";
import { ATTRIBUTE_SLUG_MAX_LENGTH } from "@/lib/constants/catalog-field-limits";

const truncateSlug = (value: string, maxLength: number) => {
  if (value.length <= maxLength) return value;

  const trimmed = value.slice(0, maxLength).replace(/-+$/g, "");
  return trimmed || value.slice(0, maxLength);
};

export function formatDate(value: string) {
  return new Date(value).toLocaleString("ro-RO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function getActivePrice(preturi: Pret[]) {
  const now = Date.now();
  const priority: Record<TipPret, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  return preturi
    .filter((pret) => {
      const start = new Date(pret.validDin).getTime();
      const end = pret.validPana ? new Date(pret.validPana).getTime() : Infinity;
      return start <= now && now <= end;
    })
    .sort((a, b) => {
      const byPriority = (priority[b.tip] ?? 0) - (priority[a.tip] ?? 0);
      if (byPriority !== 0) return byPriority;

      const byValidDin =
        new Date(b.validDin).getTime() - new Date(a.validDin).getTime();
      if (byValidDin !== 0) return byValidDin;

      return b.id - a.id;
    })[0];
}

export function overlaps(
  aStart: string,
  aEnd: string | undefined,
  bStart: string,
  bEnd: string | undefined,
) {
  const a0 = new Date(aStart).getTime();
  const a1 = aEnd ? new Date(aEnd).getTime() : Infinity;
  const b0 = new Date(bStart).getTime();
  const b1 = bEnd ? new Date(bEnd).getTime() : Infinity;
  return a0 <= b1 && b0 <= a1;
}

export function generateSlug(text: string) {
  return generateSharedSlug(text);
}

export function generateAttributeSlug(text: string) {
  return truncateSlug(generateSharedSlug(text), ATTRIBUTE_SLUG_MAX_LENGTH);
}

export function generateAttributeValueSlug(label: string, value: string) {
  const normalizedLabel = label.trim();
  const normalizedValue = value.trim();
  const slugSource =
    normalizedLabel &&
    normalizedValue &&
    normalizedLabel.toLowerCase() !== normalizedValue.toLowerCase()
      ? `${normalizedLabel} ${normalizedValue}`
      : normalizedLabel || normalizedValue;

  return truncateSlug(generateSharedSlug(slugSource), ATTRIBUTE_SLUG_MAX_LENGTH);
}

export function formatVariantAttributeValueDisplay(
  value: string,
  valueLabel?: string,
) {
  const normalizedValue = value.trim();
  const normalizedLabel = valueLabel?.trim() ?? "";

  if (!normalizedLabel) return normalizedValue || "-";
  if (!normalizedValue) return normalizedLabel;
  if (normalizedLabel.toLowerCase() === normalizedValue.toLowerCase()) {
    return normalizedLabel;
  }

  return `${normalizedLabel} (${normalizedValue})`;
}

export function isHexColorValue(value: string) {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

export function generateVariantImageAlt(
  variantSlugOrName: string,
  imageIndex: number,
) {
  const base = generateSharedSlug(variantSlugOrName) || "imagine-varianta";
  return `${base}-${imageIndex}`;
}

export function generateSku(brandName: string, text: string) {
  const cleanBrand = brandName.replace(/[^a-zA-Z]/g, "").toUpperCase();
  const brandCode = (cleanBrand || "BRND").slice(0, 4);

  const tokens = text
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  const colorMap: Record<string, string> = {
    negru: "BLK",
    alb: "WHT",
    rosu: "RED",
    "roșu": "RED",
    verde: "GRN",
    albastru: "BLU",
    auriu: "GLD",
    gri: "GRY",
    argintiu: "SLV",
  };

  const parts: string[] = [];
  for (const raw of tokens) {
    const lower = raw.toLowerCase();
    if (/^\d+(gb|tb)$/i.test(lower)) {
      parts.push(lower.toUpperCase());
      continue;
    }
    if (/^\d+$/.test(lower)) {
      parts.push(lower.toUpperCase());
      continue;
    }
    if (colorMap[lower]) {
      parts.push(colorMap[lower]);
      continue;
    }

    // common shortcuts
    if (lower === "iphone") parts.push("IP");
    else if (lower === "airpods") parts.push("AP");
    else if (lower === "pro") parts.push("P");
    else if (lower === "max") parts.push("M");
    else if (lower === "mini") parts.push("MN");
    else parts.push(raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 3));
  }

  const body = parts.filter(Boolean).join("-");
  return [brandCode, body].filter(Boolean).join("-");
}
