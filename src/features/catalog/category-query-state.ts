export const CATEGORY_PAGE_SIZE = 24;

// ponytail: prag ales din audit (30-50); sub el listarea ramane accesibila,
// dar noindex si in afara sitemap-ului pana se umple.
export const THIN_LISTING_MIN_PRODUCTS = 30;

export type CategorySort =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "newest"
  | "popular";

export type CategoryQueryState = {
  page: number;
  sort: CategorySort;
  subcategories: string[];
  brands: string[];
  onlyNew: boolean;
  onlyTop: boolean;
  onlyDiscounted: boolean;
  minPrice?: number;
  maxPrice?: number;
  attributeValues: Record<string, string[]>;
  attributeRanges: Record<string, { min: number; max: number }>;
};

export type CategorySearchParams = Record<
  string,
  string | string[] | undefined
>;

const SORT_OPTIONS = new Set<CategorySort>([
  "recommended",
  "price-asc",
  "price-desc",
  "newest",
  "popular",
]);

const MAX_PAGE = 1000;
const MAX_LIST_FILTERS = 20;
const MAX_ATTRIBUTE_FILTERS = 20;
const MAX_VALUES_PER_ATTRIBUTE = 20;
const MAX_FILTER_LENGTH = 255;
const MAX_INTEGER_ID = 2_147_483_647;
const MAX_PRICE = 10_000_000_000;

const values = (
  value: string | string[] | undefined,
  maxItems = MAX_LIST_FILTERS,
  maxLength = MAX_FILTER_LENGTH,
) =>
  (Array.isArray(value) ? value.slice(0, maxItems) : value == null ? [] : [value])
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= maxLength);

const unique = (items: string[]) => [...new Set(items)];

const positiveInteger = (
  value: string | undefined,
  fallback: number,
  max = MAX_INTEGER_ID,
) => {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= max ? parsed : fallback;
};

const nonNegativeNumber = (value: string | undefined, max = MAX_PRICE) => {
  if (value == null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max ? parsed : undefined;
};

const flag = (value: string | undefined) =>
  value === "1" || value === "true";

export const parseCategoryQueryState = (
  params: CategorySearchParams,
): CategoryQueryState => {
  const sortValue = values(params.sort)[0] as CategorySort | undefined;
  const attributeValues: Record<string, string[]> = {};
  const attributeRanges: Record<string, { min: number; max: number }> = {};

  values(
    params.attr,
    MAX_ATTRIBUTE_FILTERS * MAX_VALUES_PER_ATTRIBUTE,
    64,
  ).forEach((entry) => {
    const [attributeId, valueId, extra] = entry.split(":");
    if (
      extra != null ||
      !positiveInteger(attributeId, 0) ||
      !positiveInteger(valueId, 0)
    ) {
      return;
    }
    if (
      !attributeValues[attributeId] &&
      Object.keys(attributeValues).length >= MAX_ATTRIBUTE_FILTERS
    ) {
      return;
    }
    if ((attributeValues[attributeId]?.length ?? 0) >= MAX_VALUES_PER_ATTRIBUTE) {
      return;
    }
    attributeValues[attributeId] = unique([
      ...(attributeValues[attributeId] ?? []),
      valueId,
    ]);
  });

  values(params.range, MAX_ATTRIBUTE_FILTERS, 96).forEach((entry) => {
    const [attributeId, rawMin, rawMax, extra] = entry.split(":");
    const min = nonNegativeNumber(rawMin);
    const max = nonNegativeNumber(rawMax);
    if (
      extra != null ||
      !positiveInteger(attributeId, 0) ||
      min == null ||
      max == null ||
      min > max
    ) {
      return;
    }
    attributeRanges[attributeId] = { min, max };
  });

  return {
    page: Math.min(
      positiveInteger(values(params.page, 1, 16)[0], 1, Number.MAX_SAFE_INTEGER),
      MAX_PAGE,
    ),
    sort: sortValue && SORT_OPTIONS.has(sortValue) ? sortValue : "recommended",
    subcategories: unique(values(params.sub)),
    brands: unique(values(params.brand)),
    onlyNew: flag(values(params.new)[0]),
    onlyTop: flag(values(params.top)[0]),
    onlyDiscounted: flag(values(params.discount)[0]),
    minPrice: nonNegativeNumber(values(params.minPrice)[0]),
    maxPrice: nonNegativeNumber(values(params.maxPrice)[0]),
    attributeValues,
    attributeRanges,
  };
};

export const buildCategoryQueryHref = (
  slug: string,
  state: CategoryQueryState,
) => {
  // O singura subcategorie are pagina ei indexabila; doar combinatiile raman
  // filtru `?sub=` pe categorie.
  const [onlySubcategory] =
    state.subcategories.length === 1 ? state.subcategories : [];
  const params = new URLSearchParams();
  if (state.page > 1) params.set("page", String(state.page));
  if (state.sort !== "recommended") params.set("sort", state.sort);
  if (!onlySubcategory) {
    state.subcategories.forEach((value) => params.append("sub", value));
  }
  state.brands.forEach((value) => params.append("brand", value));
  if (state.onlyNew) params.set("new", "1");
  if (state.onlyTop) params.set("top", "1");
  if (state.onlyDiscounted) params.set("discount", "1");
  if (state.minPrice != null) params.set("minPrice", String(state.minPrice));
  if (state.maxPrice != null) params.set("maxPrice", String(state.maxPrice));
  Object.entries(state.attributeValues).forEach(([attributeId, valueIds]) => {
    valueIds.forEach((valueId) => params.append("attr", `${attributeId}:${valueId}`));
  });
  Object.entries(state.attributeRanges).forEach(([attributeId, range]) => {
    params.append("range", `${attributeId}:${range.min}:${range.max}`);
  });

  const query = params.toString();
  const path = onlySubcategory
    ? `/categorie/${encodeURIComponent(slug)}/${encodeURIComponent(onlySubcategory)}`
    : `/categorie/${encodeURIComponent(slug)}`;
  return `${path}${query ? `?${query}` : ""}`;
};
