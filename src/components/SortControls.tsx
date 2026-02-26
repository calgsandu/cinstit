"use client";

import { useMemo, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import type { CategoryAttributeDefinition } from "@/components/CategoryPageClient";
import { type Filters } from "@/components/FilterSidebar";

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
}

const SortControls = ({
  sortBy,
  onSortChange,
  filters,
  onRemoveFilter,
  subcategoryLabels,
  attributes,
}: SortControlsProps) => {
  const [showSortMenu, setShowSortMenu] = useState(false);

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: "recommended", label: "Recomandate" },
    { value: "price-asc", label: "Pret crescator" },
    { value: "price-desc", label: "Pret descrescator" },
    { value: "newest", label: "Cele mai noi" },
    { value: "popular", label: "Cele mai vandute" },
  ];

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

  const hasPriceFilter = filters.priceRange.min > 0 || filters.priceRange.max < 999999;

  const activeFiltersCount =
    filters.brands.length +
    filters.subcategories.length +
    activeAttributeValuesCount +
    activeAttributeRangesCount +
    Number(hasPriceFilter);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative">
          <button
            onClick={() => setShowSortMenu((prev) => !prev)}
            className="flex items-center gap-2 px-6 py-3 bg-cinstit-secondary text-cinstit-brown border-1 border-cinstit-brown font-bold text-lg rounded-2xl hover:bg-cinstit-browndeschis transition-colors shadow-lg"
          >
            <span>Sorteaza</span>
            <ChevronDown
              className={`w-5 h-5 transition-transform ${showSortMenu ? "rotate-180" : ""}`}
            />
          </button>

          {showSortMenu && (
            <div className="absolute top-full mt-2 left-0 bg-cinstit-secondary rounded-2xl shadow-2xl border-2 border-cinstit-browndeschis z-50 min-w-[250px] overflow-hidden">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    onSortChange(option.value);
                    setShowSortMenu(false);
                  }}
                  className={`w-full text-left px-4 py-3 text-lg font-semibold transition-colors ${
                    sortBy === option.value
                      ? "bg-cinstit-brown text-cinstit-secondary"
                      : "text-cinstit-brown hover:bg-cinstit-main"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeFiltersCount > 0 && (
          <div className="text-cinstit-brown font-semibold text-lg whitespace-nowrap">
            {activeFiltersCount} filtre active
          </div>
        )}
      </div>

      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.subcategories.map((subcategorySlug) => (
            <div
              key={`subcategory-${subcategorySlug}`}
              className="flex items-center gap-2 px-4 py-2 bg-cinstit-brown text-cinstit-secondary rounded-full font-semibold text-base"
            >
              <span>{subcategoryLabelBySlug.get(subcategorySlug) ?? subcategorySlug}</span>
              <button
                onClick={() => onRemoveFilter("subcategories", subcategorySlug)}
                className="hover:bg-cinstit-browndeschis rounded-full p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}

          {filters.brands.map((brand) => (
            <div
              key={`brand-${brand}`}
              className="flex items-center gap-2 px-4 py-2 bg-cinstit-brown text-cinstit-secondary rounded-full font-semibold text-base"
            >
              <span>{brand}</span>
              <button
                onClick={() => onRemoveFilter("brands", brand)}
                className="hover:bg-cinstit-browndeschis rounded-full p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}

          {Object.entries(filters.attributeValues).flatMap(([attributeId, valueIds]) =>
            valueIds.map((valueId) => {
              const key = `${attributeId}:${valueId}`;
              const label = valueLabelByAttributeAndId.get(key) ?? valueId;
              const attributeLabel = attributeById.get(attributeId)?.name ?? "Atribut";

              return (
                <div
                  key={`attribute-${key}`}
                  className="flex items-center gap-2 px-4 py-2 bg-cinstit-brown text-cinstit-secondary rounded-full font-semibold text-base"
                >
                  <span>{`${attributeLabel}: ${label}`}</span>
                  <button
                    onClick={() => onRemoveFilter("attributeValues", key)}
                    className="hover:bg-cinstit-browndeschis rounded-full p-1 transition-colors"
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
              className="flex items-center gap-2 px-4 py-2 bg-cinstit-brown text-cinstit-secondary rounded-full font-semibold text-base"
            >
              <span>{`${attributeById.get(attributeId)?.name ?? "Interval"}: ${range.min} - ${range.max}`}</span>
              <button
                onClick={() => onRemoveFilter("attributeRanges", attributeId)}
                className="hover:bg-cinstit-browndeschis rounded-full p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}

          {hasPriceFilter && (
            <div className="flex items-center gap-2 px-4 py-2 bg-cinstit-brown text-cinstit-secondary rounded-full font-semibold text-base">
              <span>
                {filters.priceRange.min} - {filters.priceRange.max} LEI
              </span>
              <button
                onClick={() => onRemoveFilter("priceRange", "")}
                className="hover:bg-cinstit-browndeschis rounded-full p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SortControls;
