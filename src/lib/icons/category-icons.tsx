import { createElement, type ComponentProps } from "react";
import { Package, icons, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const lucideIconRecord = icons as unknown as Record<string, LucideIcon>;
const DATA_URL_PREFIX = "data:image/svg+xml;base64,";

const decodeBase64 = (value: string) => {
  if (typeof atob === "function") {
    return atob(value);
  }

  return Buffer.from(value, "base64").toString("utf8");
};

const toPascalCase = (value: string) =>
  value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join("");

export const extractLucideIconKeyFromDataUrl = (
  value: string | null | undefined,
) => {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (!trimmed.startsWith(DATA_URL_PREFIX)) return undefined;

  try {
    const svgMarkup = decodeBase64(trimmed.slice(DATA_URL_PREFIX.length));
    const classMatch = svgMarkup.match(/class=["'][^"']*lucide-([a-z0-9-]+)/i);
    const dataLucideMatch = svgMarkup.match(/data-lucide=["']([a-z0-9-]+)["']/i);
    const iconKey = classMatch?.[1] ?? dataLucideMatch?.[1];

    return iconKey?.trim().toLowerCase() || undefined;
  } catch {
    return undefined;
  }
};

export const normalizeCategoryIconKey = (
  value: string | null | undefined,
) => {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  const directKey = trimmed.toLowerCase();
  if (lucideIconRecord[toPascalCase(directKey)]) {
    return directKey;
  }

  return extractLucideIconKeyFromDataUrl(trimmed);
};

export const isLucideCategoryIconValue = (
  value: string | null | undefined,
): boolean => Boolean(normalizeCategoryIconKey(value));

export const getCategoryIconLabel = (value: string | null | undefined) => {
  const iconKey = normalizeCategoryIconKey(value);
  if (!iconKey) return "Fara icon";

  return iconKey
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

export const getCategoryIconComponent = (
  value: string | null | undefined,
): LucideIcon => {
  const iconKey = normalizeCategoryIconKey(value);
  if (!iconKey) return Package;

  return lucideIconRecord[toPascalCase(iconKey)] ?? Package;
};

type CategoryIconGlyphProps = Omit<ComponentProps<"svg">, "children"> & {
  icon?: string | null;
  strokeWidth?: number;
};

export function CategoryIconGlyph({
  icon,
  className,
  strokeWidth = 2.15,
  ...props
}: CategoryIconGlyphProps) {
  return createElement(getCategoryIconComponent(icon), {
    "aria-hidden": true,
    className: cn("shrink-0", className),
    strokeWidth,
    ...props,
  });
}
