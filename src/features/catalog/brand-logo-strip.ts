export const BRAND_STRIP_MIN_ITEMS = 8;
export const BRAND_STRIP_MAX_ITEMS = 12;
export const BRAND_STRIP_IMAGE_LIMIT = 4;

export type BrandLogoStripBrand = {
  name: string;
  logoUrl?: string | null;
};

export type BrandLogoStripItem = BrandLogoStripBrand & {
  shouldRenderImage: boolean;
};

const normalizeBrandName = (value: string) => value.trim().toLocaleLowerCase();

export const getBrandLogoStripItems = (
  brands: BrandLogoStripBrand[],
  activeBrands: string[],
): BrandLogoStripItem[] => {
  const activeBrandNames = new Set(activeBrands.map(normalizeBrandName));
  const filteredBrands = brands.filter((brand) => brand.name.trim() !== "");

  if (filteredBrands.length <= 5) return [];

  const activeItems = filteredBrands.filter((brand) =>
    activeBrandNames.has(normalizeBrandName(brand.name)),
  );
  const inactiveItems = filteredBrands.filter(
    (brand) => !activeBrandNames.has(normalizeBrandName(brand.name)),
  );
  const orderedItems = [...activeItems, ...inactiveItems];
  const cappedItems = orderedItems.slice(0, BRAND_STRIP_MAX_ITEMS);
  const repeatedItems = [...cappedItems];

  while (
    repeatedItems.length < BRAND_STRIP_MIN_ITEMS &&
    cappedItems.length > 0
  ) {
    repeatedItems.push(...cappedItems);
  }

  return repeatedItems.slice(0, BRAND_STRIP_MAX_ITEMS).map((brand, index) => ({
    ...brand,
    shouldRenderImage: Boolean(brand.logoUrl) && index < BRAND_STRIP_IMAGE_LIMIT,
  }));
};
