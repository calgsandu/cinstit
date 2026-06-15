export const CATEGORY_PAGE_SIZE = 24;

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

const values = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value : value == null ? [] : [value])
    .map((item) => item.trim())
    .filter(Boolean);

const unique = (items: string[]) => [...new Set(items)];

const positiveInteger = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const nonNegativeNumber = (value: string | undefined) => {
  if (value == null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
};

const flag = (value: string | undefined) =>
  value === "1" || value === "true";

export const parseCategoryQueryState = (
  params: CategorySearchParams,
): CategoryQueryState => {
  const sortValue = values(params.sort)[0] as CategorySort | undefined;
  const attributeValues: Record<string, string[]> = {};
  const attributeRanges: Record<string, { min: number; max: number }> = {};

  values(params.attr).forEach((entry) => {
    const [attributeId, valueId, extra] = entry.split(":");
    if (
      extra != null ||
      !positiveInteger(attributeId, 0) ||
      !positiveInteger(valueId, 0)
    ) {
      return;
    }
    attributeValues[attributeId] = unique([
      ...(attributeValues[attributeId] ?? []),
      valueId,
    ]);
  });

  values(params.range).forEach((entry) => {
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
    page: positiveInteger(values(params.page)[0], 1),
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
  const params = new URLSearchParams();
  if (state.page > 1) params.set("page", String(state.page));
  if (state.sort !== "recommended") params.set("sort", state.sort);
  state.subcategories.forEach((value) => params.append("sub", value));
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
  return `/categorie/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`;
};
