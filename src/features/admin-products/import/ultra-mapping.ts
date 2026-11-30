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
  // Specifications: groups of properties with localized name + value.
  property_groups?: UltraPropertyGroup[] | null;
};

export type UltraProperty = {
  property_name?: Localized;
  property_code?: string;
  property_type?: string;
  value?: Localized;
  value_name?: string | number | null;
  sort_order?: number;
};

export type UltraPropertyGroup = {
  group_name?: Localized;
  group_order?: number;
  properties?: UltraProperty[] | null;
};

export type MappedAttribute = {
  attrName: string;
  attrSlug: string;
  tipValoare: "text" | "color" | "number";
  valueLabel: string;
  valueSlug: string;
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

  // Ultra n-are descriere in romana la ~12% din produse; descrierile lui sunt
  // oricum rezumate de specificatii ("Ecran: 6,5\" ..."), deci le facem la fel.
  const description =
    product.description_by_language?.romanian?.trim() || specsDescription(product);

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

  // Prices: fixed_price = recommended retail (usually MDL), user_price = dealer
  // cost (USD, reference only). promo_b2b is intentionally NOT used.
  const priceMdl = toMdl(product.fixed_price, fallbackRate); // standard/retail
  const costMdl = toMdl(product.user_price, fallbackRate); // reference only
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
    costMdl,
    active,
    quantity,
    imageUrls,
  };
}

// Canonicalise near-duplicate attribute names (spelling/spacing variants) onto
// one name so the import never links to both. Keys are normalized (lower+trim).
const ATTRIBUTE_NAME_CANONICAL: Record<string, string> = {
  "viteză lanț": "Viteza lanțului",
  "viteza lant": "Viteza lanțului",
  "lungimea lamă": "Lungime lamă",
  "lungimea lama": "Lungime lamă",
  "capacitatea bateriei (ah)": "Capacitate baterie",
  "capacitate acumulator": "Capacitate baterie",
};

const SPECS_DESCRIPTION_LINES = 8;

// Descrierea e a produsului, comuna tuturor variantelor: culoarea si memoria
// difera de la o varianta la alta, deci raman doar in selector si in specificatii.
const VARIANT_SPECIFIC_ATTRIBUTE = /culoare|nuan[tț][aă]|memori|stocare|\bram\b/i;

/** Primele specificatii, o linie "Nume: valoare" fiecare (fara valori rusesti). */
function specsDescription(product: UltraProduct): string | null {
  const lines = extractAttributes(product)
    .filter((a) => !VARIANT_SPECIFIC_ATTRIBUTE.test(a.attrName))
    .map((a) => `${a.attrName}: ${a.valueLabel}`)
    .filter((line) => !/[\u0400-\u04FF]/.test(line))
    .slice(0, SPECS_DESCRIPTION_LINES);
  return lines.length ? lines.join("\n") : null;
}

/** Flatten Ultra property_groups into attribute/value pairs (RO). One value per
 *  attribute (the schema allows a single value per attribute per variant), so
 *  the first occurrence of a property name wins. */
export function extractAttributes(product: UltraProduct): MappedAttribute[] {
  const groups = Array.isArray(product.property_groups)
    ? product.property_groups
    : [];
  const result: MappedAttribute[] = [];
  const seen = new Set<string>();
  for (const group of groups) {
    const props = Array.isArray(group?.properties) ? group.properties : [];
    for (const prop of props) {
      const rawName = pickRo(prop?.property_name)?.trim();
      if (!rawName) continue;
      const attrName = ATTRIBUTE_NAME_CANONICAL[rawName.toLowerCase()] ?? rawName;
      const vn = prop?.value_name;
      const fromName =
        typeof vn === "string"
          ? vn.trim()
          : typeof vn === "number"
            ? String(vn)
            : "";
      const valueLabel = (fromName || pickRo(prop?.value) || "").trim();
      if (!valueLabel) continue;
      const key = attrName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        attrName,
        attrSlug: generateSlug(attrName) || attrName.toLowerCase(),
        tipValoare: /culoare|color/i.test(attrName) ? "color" : "text",
        valueLabel,
        valueSlug: generateSlug(valueLabel) || valueLabel.toLowerCase(),
      });
    }
  }
  return result;
}
