import { generateSlug } from "@/lib/utils/slug";

export type UltraNamedRef = { uuid?: string; name?: string } | null | undefined;

export type UltraProduct = {
  ultra_code: string;
  ultra_uuid?: string;
  product_name: string;
  quantity?: number;
  brand?: UltraNamedRef;
  category?: UltraNamedRef;
  price?: {
    amount?: number;
    currency?: string;
    price_type?: string;
  } | null;
  updated_at?: string;
};

export type MappedProduct = {
  ultraCode: string;
  ultraUuid: string | null;
  productName: string;
  productSlug: string;
  brandName: string | null;
  brandSlug: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  priceMdl: number;
  quantity: number;
};

export function convertUsdToMdl(amountUsd: number, rate: number): number {
  if (!Number.isFinite(amountUsd) || !Number.isFinite(rate)) return 0;
  const value = amountUsd * rate;
  if (value <= 0) return 0;
  return Math.round(value * 100) / 100;
}

export function mapUltraProduct(
  product: UltraProduct,
  usdToMdlRate: number,
): MappedProduct {
  const ultraCode = (product.ultra_code ?? "").trim();
  if (!ultraCode) {
    throw new Error("Produs Ultra fara ultra_code.");
  }

  const productName = (product.product_name ?? "").trim();
  if (!productName) {
    throw new Error(`Produs Ultra ${ultraCode} fara nume.`);
  }

  const brandName = product.brand?.name?.trim() || null;
  const categoryName = product.category?.name?.trim() || null;

  const rawQuantity = Number(product.quantity);
  const quantity =
    Number.isFinite(rawQuantity) && rawQuantity > 0 ? Math.trunc(rawQuantity) : 0;

  const amount = Number(product.price?.amount);
  const priceMdl = convertUsdToMdl(
    Number.isFinite(amount) ? amount : 0,
    usdToMdlRate,
  );

  return {
    ultraCode,
    ultraUuid: product.ultra_uuid?.trim() || null,
    productName,
    productSlug: generateSlug(productName) || `produs-${ultraCode.toLowerCase()}`,
    brandName,
    brandSlug: brandName ? generateSlug(brandName) || null : null,
    categoryName,
    categorySlug: categoryName ? generateSlug(categoryName) || null : null,
    priceMdl,
    quantity,
  };
}
