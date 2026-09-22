"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import type { CategoryAttributeDefinition } from "@/features/catalog/components/CategoryPageClient";
import { type Filters } from "@/features/catalog/components/FilterSidebar";

export type SortOption =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "newest"
  | "popular";

interface SortControlsProps {
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  filters: Filters;
  onRemoveFilter: (type: keyof Filters, value: string) => void;
  subcategoryLabels: Array<{ slug: string; label: string }>;
  attributes: CategoryAttributeDefinition[];
  defaultMinPrice: number;
  defaultMaxPrice: number;
  // Randul de sortare e singurul rand de controale de pe mobil: butonul de
  // filtre intra in stanga lui, numarul de rezultate in dreapta, ca sa nu mai
  // fie trei bare pline pe latime inainte de primul produs.
  leading?: ReactNode;
  trailing?: ReactNode;
}

const SortControls = ({
  sortBy,
  onSortChange,
  filters,
  onRemoveFilter,
  subcategoryLabels,
  attributes,
  defaultMinPrice,
  defaultMaxPrice,
  leading,
  trailing,
}: SortControlsProps) => {
  const [showSortMenu, setShowSortMenu] = useState(false);

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: "recommended", label: "Recomandate" },
    { value: "price-asc", label: "Preț crescator" },
    { value: "price-desc", label: "Preț descrescator" },
    { value: "newest", label: "Cele mai noi" },
    { value: "popular", label: "Cele mai vândute" },
  ];
  const activeSortLabel =
    sortOptions.find((option) => option.value === sortBy)?.label ?? "Sorteaza dupa";

  const subcategoryLabelBySlug = useMemo(
    () => new Map(subcategoryLabels.map((subcategory) => [subcategory.slug, subcategory.label])),
    [subcategoryLabels],
  );

  const attributeById = useMemo(
    () => new Map(attributes.map((attribute) => [attribute.id, attribute])),
    [attributes],
  );

  const valueLabelByAttributeAndId = useMemo(() => {
    const map = new Map<string, string>();
    attributes.forEach((attribute) => {
      attribute.values.forEach((value) => {
        map.set(`${attribute.id}:${value.id}`, value.label);
      });
    });
    return map;
  }, [attributes]);

  const activeAttributeValuesCount = Object.values(filters.attributeValues).reduce(
    (total, values) => total + values.length,
    0,
  );

  const activeAttributeRangesCount = Object.keys(filters.attributeRanges).length;

  const hasPriceFilter =
    filters.priceRange.min !== defaultMinPrice || filters.priceRange.max !== defaultMaxPrice;
  const activeProductFlagsCount =
    Number(filters.onlyNew) + Number(filters.onlyTop) + Number(filters.onlyDiscounted);

  const activeFiltersCount =
    filters.brands.length +
    filters.subcategories.length +
    activeProductFlagsCount +
    activeAttributeValuesCount +
    activeAttributeRangesCount +
    Number(hasPriceFilter);

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
          <div className="flex flex-1 flex-wrap gap-1.5 sm:gap-2">
            {filters.subcategories.map((subcategorySlug) => (
              <div
                key={`subcategory-${subcategorySlug}`}
                className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base"
              >
                <span>{subcategoryLabelBySlug.get(subcategorySlug) ?? subcategorySlug}</span>
                <button
                  onClick={() => onRemoveFilter("subcategories", subcategorySlug)}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {filters.brands.map((brand) => (
              <div
                key={`brand-${brand}`}
                className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base"
              >
                <span>{brand}</span>
                <button
                  onClick={() => onRemoveFilter("brands", brand)}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {filters.onlyNew && (
              <div className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base">
                <span>Produse noi</span>
                <button
                  onClick={() => onRemoveFilter("onlyNew", "")}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {filters.onlyTop && (
              <div className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base">
                <span>Produse top</span>
                <button
                  onClick={() => onRemoveFilter("onlyTop", "")}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {filters.onlyDiscounted && (
              <div className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base">
                <span>La reducere</span>
                <button
                  onClick={() => onRemoveFilter("onlyDiscounted", "")}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {Object.entries(filters.attributeValues).flatMap(([attributeId, valueIds]) =>
              valueIds.map((valueId) => {
                const key = `${attributeId}:${valueId}`;
                const label = valueLabelByAttributeAndId.get(key) ?? valueId;
                const attributeLabel = attributeById.get(attributeId)?.name ?? "Atribut";

                return (
                  <div
                    key={`attribute-${key}`}
                    className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base"
                  >
                    <span>{`${attributeLabel}: ${label}`}</span>
                    <button
                      onClick={() => onRemoveFilter("attributeValues", key)}
                      className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              }),
            )}

            {Object.entries(filters.attributeRanges).map(([attributeId, range]) => (
              <div
                key={`range-${attributeId}`}
                className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base"
              >
                <span>{`${attributeById.get(attributeId)?.name ?? "Interval"}: ${range.min} - ${range.max}`}</span>
                <button
                  onClick={() => onRemoveFilter("attributeRanges", attributeId)}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {hasPriceFilter && (
              <div className="flex items-center gap-1 rounded-full border border-cinstit-brown/15 bg-cinstit-main px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:gap-2 sm:px-4 sm:py-2 sm:text-base">
                <span>
                  {filters.priceRange.min} - {filters.priceRange.max} LEI
                </span>
                <button
                  onClick={() => onRemoveFilter("priceRange", "")}
                  className="rounded-full p-1 transition-colors hover:bg-cinstit-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="whitespace-nowrap rounded-full bg-cinstit-highlight/45 px-2.5 py-1 text-[0.85rem] font-semibold text-cinstit-brown sm:px-4 sm:py-2 sm:text-base">
            {activeFiltersCount} filtre active
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 sm:gap-3">
        {leading}
        <div className="relative min-w-0">
          <button
            onClick={() => setShowSortMenu((prev) => !prev)}
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-cinstit-brown/10 bg-cinstit-secondary px-3 py-2 text-[0.95rem] font-bold text-cinstit-brown transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25 sm:min-h-[3.25rem] sm:gap-2 sm:px-5 sm:py-3 sm:text-base"
            aria-label={`Sorteaza dupa: ${activeSortLabel}`}
          >
            <span>{activeSortLabel}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform sm:h-5 sm:w-5 ${showSortMenu ? "rotate-180" : ""}`}
            />
          </button>

          {showSortMenu && (
            <div className="absolute left-0 top-full z-50 mt-1.5 min-w-[200px] overflow-hidden rounded-[1rem] border border-cinstit-brown/8 bg-cinstit-secondary shadow-[0_22px_45px_-30px_rgba(78,31,0,0.45)] sm:mt-2 sm:min-w-[240px] sm:rounded-[1.25rem]">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    onSortChange(option.value);
                    setShowSortMenu(false);
                  }}
                  className={`w-full px-3.5 py-2 text-left text-[0.85rem] font-semibold transition-colors sm:px-4 sm:py-3 sm:text-base ${
                    sortBy === option.value
                      ? "bg-cinstit-brown text-cinstit-secondary"
                      : "text-cinstit-brown hover:bg-white/70"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {trailing}
      </div>
    </div>
  );
};

export default SortControls;
