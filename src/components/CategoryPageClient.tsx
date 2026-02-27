"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Filter, X } from "lucide-react";
import FilterSidebar, { type Filters } from "@/components/FilterSidebar";
import SortControls, { type SortOption } from "@/components/SortControls";
import ProductCard from "@/components/ProductCard";

export type CategoryAttributeValueDefinition = {
  id: string;
  label: string;
  value: string;
  slug: string;
  count: number;
};

export type CategoryAttributeDefinition = {
  id: string;
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  values: CategoryAttributeValueDefinition[];
  range?: { min: number; max: number };
};

export type CategoryProductAttribute = {
  attributeId: string;
  valueId: string;
  valueType: "text" | "color" | "number" | "boolean";
  numericValue?: number;
};

export type CategoryProductCard = {
  id: string;
  title: string;
  price: number;
  oldPrice?: number;
  image: string;
  isNew: boolean;
  isDiscounted: boolean;
  isWishlisted?: boolean;
  slug: string;
  isTop: boolean;
  createdAt?: string;
  brand: string;
  subcategorySlug: string;
  attributes: CategoryProductAttribute[];
};

export type CategoryPageInitialData = {
  category: {
    slug: string;
    label: string;
    subcategories: Array<{ slug: string; label: string }>;
  };
  fixedSubcategorySlug?: string;
  products: CategoryProductCard[];
  brands: string[];
  minPrice: number;
  maxPrice: number;
  attributes: CategoryAttributeDefinition[];
  attributesBySubcategory: Record<string, string[]>;
};

type CategoryPageClientProps = {
  data: CategoryPageInitialData;
};

const getAttributeIntersection = (
  selectedSubcategories: string[],
  attributesBySubcategory: Record<string, string[]>,
) => {
  if (selectedSubcategories.length === 0) {
    return new Set(Object.values(attributesBySubcategory).flat());
  }

  const selectedSets = selectedSubcategories
    .map((slug) => new Set(attributesBySubcategory[slug] ?? []))
    .filter((set) => set.size > 0);

  if (selectedSets.length === 0) {
    return new Set<string>();
  }

  const [first, ...rest] = selectedSets;
  const intersection = new Set<string>(first);

  for (const attributeId of [...intersection]) {
    if (!rest.every((set) => set.has(attributeId))) {
      intersection.delete(attributeId);
    }
  }

  return intersection;
};

export default function CategoryPageClient({ data }: CategoryPageClientProps) {
  const hasFixedSubcategory = Boolean(data.fixedSubcategorySlug);
  const fixedSubcategoryLabel = useMemo(
    () =>
      data.fixedSubcategorySlug
        ? data.category.subcategories.find(
            (subcategory) => subcategory.slug === data.fixedSubcategorySlug,
          )?.label
        : undefined,
    [data.category.subcategories, data.fixedSubcategorySlug],
  );
  const [filters, setFilters] = useState<Filters>({
    priceRange: { min: data.minPrice, max: data.maxPrice },
    brands: [],
    subcategories: [],
    attributeValues: {},
    attributeRanges: {},
  });
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const subcategoriesForAttributes = useMemo(() => {
    if (data.fixedSubcategorySlug) return [data.fixedSubcategorySlug];
    return filters.subcategories;
  }, [data.fixedSubcategorySlug, filters.subcategories]);

  const contextualProducts = useMemo(() => {
    if (subcategoriesForAttributes.length === 0) return data.products;
    return data.products.filter((product) =>
      subcategoriesForAttributes.includes(product.subcategorySlug),
    );
  }, [data.products, subcategoriesForAttributes]);

  const relevantAttributeIds = useMemo(
    () =>
      getAttributeIntersection(
        subcategoriesForAttributes,
        data.attributesBySubcategory,
      ),
    [subcategoriesForAttributes, data.attributesBySubcategory],
  );

  const contextualValueIdsByAttribute = useMemo(() => {
    const map = new Map<string, Set<string>>();
    contextualProducts.forEach((product) => {
      product.attributes.forEach((attribute) => {
        const bucket = map.get(attribute.attributeId) ?? new Set<string>();
        bucket.add(attribute.valueId);
        map.set(attribute.attributeId, bucket);
      });
    });
    return map;
  }, [contextualProducts]);

  const contextualRangeByAttribute = useMemo(() => {
    const map = new Map<string, { min: number; max: number }>();
    contextualProducts.forEach((product) => {
      product.attributes.forEach((attribute) => {
        if (attribute.valueType !== "number" || typeof attribute.numericValue !== "number") {
          return;
        }
        const existing = map.get(attribute.attributeId);
        if (!existing) {
          map.set(attribute.attributeId, {
            min: attribute.numericValue,
            max: attribute.numericValue,
          });
          return;
        }
        map.set(attribute.attributeId, {
          min: Math.min(existing.min, attribute.numericValue),
          max: Math.max(existing.max, attribute.numericValue),
        });
      });
    });
    return map;
  }, [contextualProducts]);

  const availableAttributes = useMemo(() => {
    return data.attributes
      .filter((attribute) => relevantAttributeIds.has(attribute.id))
      .map((attribute) => {
        if (attribute.valueType === "number") {
          const contextualRange = contextualRangeByAttribute.get(attribute.id);
          return {
            ...attribute,
            range: contextualRange ?? attribute.range,
          };
        }

        const allowedValueIds = contextualValueIdsByAttribute.get(attribute.id) ?? new Set<string>();
        return {
          ...attribute,
          values: attribute.values.filter((value) => allowedValueIds.has(value.id)),
        };
      })
      .filter((attribute) => {
        if (attribute.valueType === "number") {
          return Boolean(attribute.range);
        }
        return attribute.values.length > 0;
      });
  }, [
    contextualRangeByAttribute,
    contextualValueIdsByAttribute,
    data.attributes,
    relevantAttributeIds,
  ]);

  const normalizedFilters = useMemo(() => {
    const allowed = new Set(availableAttributes.map((attribute) => attribute.id));
    const allowedValueIdsByAttribute = new Map(
      availableAttributes.map((attribute) => [
        attribute.id,
        new Set(attribute.values.map((value) => value.id)),
      ]),
    );
    const attributeValues = Object.fromEntries(
      Object.entries(filters.attributeValues).filter(
        ([attributeId, values]) => {
          if (!allowed.has(attributeId) || values.length === 0) return false;
          const allowedValues = allowedValueIdsByAttribute.get(attributeId);
          if (!allowedValues) return false;
          return values.some((valueId) => allowedValues.has(valueId));
        },
      ),
    );
    Object.keys(attributeValues).forEach((attributeId) => {
      const allowedValues = allowedValueIdsByAttribute.get(attributeId);
      if (!allowedValues) return;
      attributeValues[attributeId] = attributeValues[attributeId].filter((valueId) =>
        allowedValues.has(valueId),
      );
      if (attributeValues[attributeId].length === 0) {
        delete attributeValues[attributeId];
      }
    });
    const attributeRanges = Object.fromEntries(
      Object.entries(filters.attributeRanges).filter(([attributeId]) => allowed.has(attributeId)),
    );

    return {
      ...filters,
      attributeValues,
      attributeRanges,
    };
  }, [availableAttributes, filters]);

  const filteredProducts = useMemo(() => {
    const activeSubcategories = data.fixedSubcategorySlug
      ? [data.fixedSubcategorySlug]
      : normalizedFilters.subcategories;

    return data.products.filter((product) => {
      if (activeSubcategories.length > 0 && !activeSubcategories.includes(product.subcategorySlug)) {
        return false;
      }

      if (normalizedFilters.brands.length > 0 && !normalizedFilters.brands.includes(product.brand)) {
        return false;
      }

      if (
        product.price < normalizedFilters.priceRange.min ||
        product.price > normalizedFilters.priceRange.max
      ) {
        return false;
      }

      const attributesById = new Map(product.attributes.map((attribute) => [attribute.attributeId, attribute]));

      for (const [attributeId, selectedValueIds] of Object.entries(normalizedFilters.attributeValues)) {
        if (selectedValueIds.length === 0) continue;
        const productAttribute = attributesById.get(attributeId);
        if (!productAttribute || !selectedValueIds.includes(productAttribute.valueId)) {
          return false;
        }
      }

      for (const [attributeId, selectedRange] of Object.entries(normalizedFilters.attributeRanges)) {
        const productAttribute = attributesById.get(attributeId);
        const numericValue = productAttribute?.numericValue;
        if (typeof numericValue !== "number") {
          return false;
        }
        if (numericValue < selectedRange.min || numericValue > selectedRange.max) {
          return false;
        }
      }

      return true;
    });
  }, [data.fixedSubcategorySlug, data.products, normalizedFilters]);

  const sortedProducts = useMemo(() => {
    const sorted = [...filteredProducts];

    switch (sortBy) {
      case "price-asc":
        return sorted.sort((a, b) => a.price - b.price);
      case "price-desc":
        return sorted.sort((a, b) => b.price - a.price);
      case "newest":
        return sorted.sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
        );
      case "popular":
        return sorted.sort((a, b) => Number(b.isTop) - Number(a.isTop));
      default:
        return sorted;
    }
  }, [filteredProducts, sortBy]);

  const handleRemoveFilter = (type: keyof Filters, value: string) => {
    if (type === "priceRange") {
      setFilters((prev) => ({
        ...prev,
        priceRange: { min: data.minPrice, max: data.maxPrice },
      }));
      return;
    }

    if (type === "attributeValues") {
      const [attributeId, valueId] = value.split(":");
      if (!attributeId || !valueId) return;

      setFilters((prev) => {
        const current = prev.attributeValues[attributeId] ?? [];
        const next = current.filter((id) => id !== valueId);
        const nextAttributeValues = { ...prev.attributeValues };

        if (next.length === 0) {
          delete nextAttributeValues[attributeId];
        } else {
          nextAttributeValues[attributeId] = next;
        }

        return {
          ...prev,
          attributeValues: nextAttributeValues,
        };
      });
      return;
    }

    if (type === "attributeRanges") {
      const attributeId = value;
      setFilters((prev) => {
        const nextRanges = { ...prev.attributeRanges };
        delete nextRanges[attributeId];
        return {
          ...prev,
          attributeRanges: nextRanges,
        };
      });
      return;
    }

    setFilters((prev) => ({
      ...prev,
      [type]: (prev[type] as string[]).filter((item) => item !== value),
    }));
  };

  return (
    <div className="min-h-screen bg-cinstit-main">
      <div className="max-w-[1750px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <nav className="flex items-center gap-2 text-lg mb-6 flex-wrap">
          <Link
            href="/"
            className="text-cinstit-brown hover:text-cinstit-browndeschis font-semibold transition-colors"
          >
            Acasa
          </Link>
          <ChevronRight className="w-5 h-5 text-cinstit-brown" />
          <Link
            href="/#categorii"
            className="text-cinstit-brown hover:text-cinstit-browndeschis font-semibold transition-colors"
          >
            Categorii
          </Link>
          <ChevronRight className="w-5 h-5 text-cinstit-brown" />
          {fixedSubcategoryLabel ? (
            <Link
              href={`/category/${data.category.slug}`}
              className="text-cinstit-brown hover:text-cinstit-browndeschis font-semibold transition-colors"
            >
              {data.category.label}
            </Link>
          ) : (
            <span className="text-cinstit-browndeschis font-bold">
              {data.category.label}
            </span>
          )}
          {fixedSubcategoryLabel && (
            <>
              <ChevronRight className="w-5 h-5 text-cinstit-brown" />
              <span className="text-cinstit-browndeschis font-bold">
                {fixedSubcategoryLabel}
              </span>
            </>
          )}
        </nav>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-cinstit-brown mb-8">
          {fixedSubcategoryLabel ?? data.category.label}
        </h1>

        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-80 flex-shrink-0">
            <div className="lg:hidden">
              <button
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="flex items-center gap-2 px-6 py-3 bg-cinstit-brown text-cinstit-secondary font-bold text-lg rounded-2xl hover:bg-cinstit-browndeschis transition-colors shadow-lg w-full justify-center"
              >
                {mobileFiltersOpen ? (
                  <>
                    <X className="w-5 h-5" />
                    <span>Inchide Filtre</span>
                  </>
                ) : (
                  <>
                    <Filter className="w-5 h-5" />
                    <span>Filtre</span>
                  </>
                )}
              </button>
            </div>

            <div className="hidden lg:block sticky top-24">
              <FilterSidebar
                filters={filters}
                onFiltersChange={setFilters}
                availableBrands={data.brands}
                availableSubcategories={data.category.subcategories}
                showSubcategoryFilter={!hasFixedSubcategory}
                availableAttributes={availableAttributes}
                minPrice={data.minPrice}
                maxPrice={data.maxPrice}
              />
            </div>

            {mobileFiltersOpen && (
              <div className="lg:hidden mt-4">
                <FilterSidebar
                  filters={filters}
                  onFiltersChange={setFilters}
                  availableBrands={data.brands}
                  availableSubcategories={data.category.subcategories}
                  showSubcategoryFilter={!hasFixedSubcategory}
                  availableAttributes={availableAttributes}
                  minPrice={data.minPrice}
                  maxPrice={data.maxPrice}
                />
              </div>
            )}
          </aside>

          <main className="flex-1">
            <div className="mb-6">
              <SortControls
                sortBy={sortBy}
                onSortChange={setSortBy}
                filters={normalizedFilters}
                onRemoveFilter={handleRemoveFilter}
                subcategoryLabels={data.category.subcategories}
                attributes={availableAttributes}
              />
            </div>

            <div className="mb-4 text-cinstit-brown font-semibold text-lg">
              {sortedProducts.length} produse gasite
            </div>

            {sortedProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                {sortedProducts.map((product) => (
                  <div key={product.id} className="flex justify-center">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <p className="text-2xl font-bold text-cinstit-brown mb-4">
                  Nu am gasit produse care sa corespunda criteriilor tale
                </p>
                <button
                  onClick={() =>
                    setFilters({
                      priceRange: { min: data.minPrice, max: data.maxPrice },
                      brands: [],
                      subcategories: [],
                      attributeValues: {},
                      attributeRanges: {},
                    })
                  }
                  className="px-6 py-3 bg-cinstit-brown text-cinstit-secondary font-bold text-lg rounded-2xl hover:bg-cinstit-browndeschis transition-colors"
                >
                  Reseteaza filtrele
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
