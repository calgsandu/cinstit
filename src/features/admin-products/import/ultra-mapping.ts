import { generateSlug } from "@/lib/utils/slug";

/** A value that may be a plain string, a JSON-encoded locale string, or a
 *  locale object `{ro, ru, en}`. */
export type Localized =
  | string
  | { ro?: string; ru?: string; en?: string }
  | null
  | undefined;

export type UltraHierarchyNode = {
  code?: string;
  uuid?: string;
  name?: Localized;
};

export type UltraProduct = {
  ultra_code: string;
  ultra_uuid?: string;
  product_name?: Localized;
  description_by_language?: {
    romanian?: string;
    russian?: string;
    english?: string;
  } | null;
  quantity?: number;
  image_urls?: string[] | null;
  brand?: { name?: string } | null;
  category?: { name?: Localized; hierarchy?: UltraHierarchyNode[] } | null;
  user_price?: {
    amount?: number;
    currency?: { name?: string; rate?: number } | null;
    price_type?: string;
  } | null;
};

export type MappedProduct = {
  ultraCode: string;
  ultraUuid: string | null;
  productName: string;
  productSlug: string;
  description: string | null;
  brandName: string | null;
  brandSlug: string | null;
  topCategoryName: string | null;
  topCategorySlug: string | null;
  subCategoryName: string | null;
  subCategorySlug: string | null;
  priceMdl: number;
  quantity: number;
  imageUrls: string[];
};

/** Pick the Romanian text from a localized value (object or JSON string),
 *  falling back to ru/en, else the raw string. */
export function pickRo(value: Localized): string | null {
  if (value == null) return null;
  if (typeof value === "object") {
    const text = value.ro || value.ru || value.en || null;
    return text ? text.trim() || null : null;
  }
  const raw = value.trim();
  if (!raw) return null;
  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { ro?: string; ru?: string; en?: string };
      const text = parsed.ro || parsed.ru || parsed.en || null;
      return text ? text.toString().trim() || null : null;
    } catch {
      return raw;
    }
  }
  return raw;
}

export function convertUsdToMdl(amountUsd: number, rate: number): number {
  if (!Number.isFinite(amountUsd) || !Number.isFinite(rate)) return 0;
  const value = amountUsd * rate;
  if (value <= 0) return 0;
  return Math.round(value * 100) / 100;
}

export function mapUltraProduct(
  product: UltraProduct,
  fallbackRate: number,
): MappedProduct {
  const ultraCode = (product.ultra_code ?? "").trim();
  if (!ultraCode) {
    throw new Error("Produs Ultra fara ultra_code.");
  }

  const productName = pickRo(product.product_name);
  if (!productName) {
    throw new Error(`Produs Ultra ${ultraCode} fara nume.`);
  }

  const description = product.description_by_language?.romanian?.trim() || null;

  const brandName = product.brand?.name?.trim() || null;

  // Category: hierarchy[0] is the top, the leaf (category.name) is the deepest.
  const hierarchy = product.category?.hierarchy ?? [];
  const topRaw = hierarchy.length > 0 ? hierarchy[0]?.name : product.category?.name;
  const leafRaw = product.category?.name;
  const topCategoryName = pickRo(topRaw);
  const leafName = pickRo(leafRaw);
  // Subcategory only if it is meaningfully different from the top.
  const subCategoryName =
    leafName && topCategoryName && leafName !== topCategoryName ? leafName : null;

  // Price: prefer the per-product rate from user_price.currency.rate.
  const amount = Number(product.user_price?.amount);
  const perProductRate = Number(product.user_price?.currency?.rate);
  const rate =
    Number.isFinite(perProductRate) && perProductRate > 0
      ? perProductRate
      : fallbackRate;
  const priceMdl = convertUsdToMdl(Number.isFinite(amount) ? amount : 0, rate);

  const rawQuantity = Number(product.quantity);
  const quantity =
    Number.isFinite(rawQuantity) && rawQuantity > 0 ? Math.trunc(rawQuantity) : 0;

  const imageUrls = Array.isArray(product.image_urls)
    ? product.image_urls
        .map((url) => (typeof url === "string" ? url.trim() : ""))
        .filter((url) => url.length > 0)
    : [];

  return {
    ultraCode,
    ultraUuid: product.ultra_uuid?.trim() || null,
    productName,
    productSlug: generateSlug(productName) || `produs-${ultraCode.toLowerCase()}`,
    description,
    brandName,
    brandSlug: brandName ? generateSlug(brandName) || null : null,
    topCategoryName,
    topCategorySlug: topCategoryName ? generateSlug(topCategoryName) || null : null,
    subCategoryName,
    subCategorySlug: subCategoryName ? generateSlug(subCategoryName) || null : null,
    priceMdl,
    quantity,
    imageUrls,
  };
}
