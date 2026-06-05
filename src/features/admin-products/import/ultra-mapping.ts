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
  // Dealer cost (USD). Kept for reference; not used as the selling price.
  user_price?: UltraPrice | null;
  // Recommended list/retail price (usually MDL). Used as the standard price.
  fixed_price?: UltraPrice | null;
  // Promo/discounted retail price (usually MDL). Used as the reducere price.
  promo_b2b?: UltraPrice | null;
};

export type UltraPrice = {
  amount?: number;
  currency?: { name?: string; rate?: number } | null;
  price_type?: string;
} | null;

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
  // Standard selling price (MDL) from fixed_price; 0 if Ultra has no retail price.
  priceMdl: number;
  // Promo price (MDL) from promo_b2b, only when below the standard price.
  promoMdl: number | null;
  // Dealer cost (MDL) from user_price — reference only.
  costMdl: number;
  // A product with a retail price is activated on import; otherwise stays draft.
  active: boolean;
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

/** Convert an Ultra price object to MDL using its own currency rate (MDL=1,
 *  USD=~17.5). Falls back to fallbackRate when the price has no rate. */
export function toMdl(
  price: UltraPrice | undefined,
  fallbackRate: number,
): number {
  const amount = Number(price?.amount);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const rate = Number(price?.currency?.rate);
  return convertUsdToMdl(amount, Number.isFinite(rate) && rate > 0 ? rate : fallbackRate);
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

  // Prices: fixed_price = recommended retail (usually MDL), promo_b2b = promo,
  // user_price = dealer cost (USD). Each price object carries its own currency
  // rate (MDL=1, USD=~17.5), so toMdl handles both with no special-casing.
  const priceMdl = toMdl(product.fixed_price, fallbackRate); // standard/retail
  const costMdl = toMdl(product.user_price, fallbackRate); // reference only
  const promoRaw = toMdl(product.promo_b2b, fallbackRate);
  const promoMdl = promoRaw > 0 && promoRaw < priceMdl ? promoRaw : null;
  const active = priceMdl > 0;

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
    promoMdl,
    costMdl,
    active,
    quantity,
    imageUrls,
  };
}
