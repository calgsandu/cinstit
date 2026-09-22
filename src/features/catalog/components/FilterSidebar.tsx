"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type {
  CategoryAttributeDefinition,
  CategoryBrandOption,
} from "@/features/catalog/components/CategoryPageClient";

const DEFAULT_VISIBLE_FILTER_SECTIONS = 6;

export interface Filters {
  priceRange: { min: number; max: number };
  brands: string[];
  subcategories: string[];
  onlyNew: boolean;
  onlyTop: boolean;
  onlyDiscounted: boolean;
  attributeValues: Record<string, string[]>;
  attributeRanges: Record<string, { min: number; max: number }>;
}

interface FilterSidebarProps {
  filters: Filters;
  availableBrands: CategoryBrandOption[];
  availableSubcategories: Array<{ slug: string; label: string }>;
  showSubcategoryFilter?: boolean;
  showAttributeFilters?: boolean;
  availableAttributes: CategoryAttributeDefinition[];
  onFiltersChange: (filters: Filters) => void;
  minPrice: number;
  maxPrice: number;
}

const normalizeColorHex = (value?: string | null) => {
  const input = value?.trim();
  if (!input) return null;
  const withHash = input.startsWith("#") ? input : `#${input}`;
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash)
    ? withHash.toUpperCase()
    : null;
};

const FilterSidebar = ({
  filters,
  availableBrands,
  availableSubcategories,
  showSubcategoryFilter = true,
  showAttributeFilters = true,
  availableAttributes,
  onFiltersChange,
  minPrice,
  maxPrice,
}: FilterSidebarProps) => {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const attributeById = useMemo(
    () => new Map(availableAttributes.map((attribute) => [attribute.id, attribute])),
    [availableAttributes],
  );

  const defaultExpandedSections = useMemo(() => {
    const orderedSections = ["price", "productState"];

    if (showSubcategoryFilter && availableSubcategories.length > 0) {
      orderedSections.push("subcategories");
    }

    if (availableBrands.length > 0) {
      orderedSections.push("brand");
    }

    if (showAttributeFilters) {
      for (const attribute of availableAttributes) {
        orderedSections.push(`attribute-${attribute.id}`);
      }
    }

    return new Set(orderedSections.slice(0, DEFAULT_VISIBLE_FILTER_SECTIONS));
  }, [
    availableAttributes,
    availableBrands.length,
    availableSubcategories.length,
    showAttributeFilters,
    showSubcategoryFilter,
  ]);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => {
      const current =
        prev[section] ??
        (hasActiveFilters.has(section) || defaultExpandedSections.has(section));
      return { ...prev, [section]: !current };
    });
  };

  const hasActiveFilters = new Set<string>();

  if (filters.priceRange.min !== minPrice || filters.priceRange.max !== maxPrice) {
    hasActiveFilters.add("price");
  }

  if (filters.onlyNew || filters.onlyTop || filters.onlyDiscounted) {
    hasActiveFilters.add("productState");
  }

  if (filters.subcategories.length > 0) {
    hasActiveFilters.add("subcategories");
  }

  if (filters.brands.length > 0) {
    hasActiveFilters.add("brand");
  }

  if (showAttributeFilters) {
    Object.entries(filters.attributeValues).forEach(([attributeId, values]) => {
      if (values.length > 0) {
        hasActiveFilters.add(`attribute-${attributeId}`);
      }
    });

    Object.keys(filters.attributeRanges).forEach((attributeId) => {
      hasActiveFilters.add(`attribute-${attributeId}`);
    });
  }

  const isSectionExpanded = (section: string) => {
    const explicitValue = expandedSections[section];
    if (explicitValue != null) return explicitValue;
    if (hasActiveFilters.has(section)) return true;
    return defaultExpandedSections.has(section);
  };

  const handlePriceChange = (type: "min" | "max", value: string) => {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;

    const nextRange = {
      ...filters.priceRange,
      [type]: numericValue,
    };

    const clamped = {
      min: Math.max(minPrice, Math.min(nextRange.min, maxPrice)),
      max: Math.max(minPrice, Math.min(nextRange.max, maxPrice)),
    };

    if (clamped.min > clamped.max) {
      if (type === "min") {
        clamped.max = clamped.min;
      } else {
        clamped.min = clamped.max;
      }
    }

    onFiltersChange({
      ...filters,
      priceRange: clamped,
    });
  };

  const handleBrandToggle = (brandName: string) => {
    const next = filters.brands.includes(brandName)
      ? filters.brands.filter((item) => item !== brandName)
      : [...filters.brands, brandName];

    onFiltersChange({
      ...filters,
      brands: next,
    });
  };

  const handleSubcategoryToggle = (subcategorySlug: string) => {
    const next = filters.subcategories.includes(subcategorySlug)
      ? filters.subcategories.filter((item) => item !== subcategorySlug)
      : [...filters.subcategories, subcategorySlug];

    onFiltersChange({
      ...filters,
      subcategories: next,
    });
  };

  const handleToggleFlag = (key: "onlyNew" | "onlyTop" | "onlyDiscounted") => {
    onFiltersChange({
      ...filters,
      [key]: !filters[key],
    });
  };

  const handleAttributeValueToggle = (attributeId: string, valueId: string) => {
    const current = filters.attributeValues[attributeId] ?? [];
    const next = current.includes(valueId)
      ? current.filter((id) => id !== valueId)
      : [...current, valueId];

    const nextValues = { ...filters.attributeValues };
    if (next.length === 0) {
      delete nextValues[attributeId];
    } else {
      nextValues[attributeId] = next;
    }

    onFiltersChange({
      ...filters,
      attributeValues: nextValues,
    });
  };

  const handleAttributeRangeChange = (
    attributeId: string,
    type: "min" | "max",
    rawValue: string,
  ) => {
    const numericValue = Number(rawValue);
    const definition = attributeById.get(attributeId);
    if (!definition?.range || !Number.isFinite(numericValue)) return;

    const current = filters.attributeRanges[attributeId] ?? definition.range;
    const nextRange = {
      ...current,
      [type]: numericValue,
    };

    const clamped = {
      min: Math.max(definition.range.min, Math.min(nextRange.min, definition.range.max)),
      max: Math.max(definition.range.min, Math.min(nextRange.max, definition.range.max)),
    };

    if (clamped.min > clamped.max) {
      if (type === "min") {
        clamped.max = clamped.min;
      } else {
        clamped.min = clamped.max;
      }
    }

    onFiltersChange({
      ...filters,
      attributeRanges: {
        ...filters.attributeRanges,
        [attributeId]: clamped,
      },
    });
  };

  return (
    <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 p-5 shadow-[0_20px_45px_-38px_rgba(78,31,0,0.45)] sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
        <div>
          <h2 className="mt-2 text-xl font-semibold text-cinstit-brown">
            Alege ce vrei sa vezi
          </h2>
        </div>
      </div>
      <div className="space-y-3">
      <div>
        <button
          onClick={() => toggleSection("price")}
          className="mb-3 flex w-full items-center justify-between text-left text-lg font-semibold text-cinstit-brown"
        >
          <span>Preț</span>
          {isSectionExpanded("price") ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </button>
        {isSectionExpanded("price") && (
          <div className="space-y-4 overflow-hidden rounded-2xl border border-cinstit-brown/8 bg-cinstit-secondary/55 p-4">
            <div className="px-1">
              <div className="relative h-2 rounded-full bg-cinstit-main/70">
                <div
                  className="absolute h-full rounded-full bg-cinstit-brown"
                  style={{
                    left: `${((filters.priceRange.min - minPrice) / Math.max(maxPrice - minPrice, 1)) * 100}%`,
                    right: `${100 - ((filters.priceRange.max - minPrice) / Math.max(maxPrice - minPrice, 1)) * 100}%`,
                  }}
                />
                <input
                  type="range"
                  min={minPrice}
                  max={maxPrice}
                  value={filters.priceRange.min}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (value <= filters.priceRange.max) {
                      handlePriceChange("min", event.target.value);
                    }
                  }}
                  className="absolute h-2 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-cinstit-secondary [&::-webkit-slider-thumb]:bg-cinstit-brown [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-cinstit-secondary [&::-moz-range-thumb]:bg-cinstit-brown"
                />
                <input
                  type="range"
                  min={minPrice}
                  max={maxPrice}
                  value={filters.priceRange.max}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (value >= filters.priceRange.min) {
                      handlePriceChange("max", event.target.value);
                    }
                  }}
                  className="absolute h-2 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-cinstit-secondary [&::-webkit-slider-thumb]:bg-cinstit-brown [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-cinstit-secondary [&::-moz-range-thumb]:bg-cinstit-brown"
                />
              </div>
            </div>
            {/* Sagetile de spinner plus padding-ul mancau ~45px din cei ~115px
                ai campului, iar preturile de 6 cifre se taiau. Le scoatem si
                pastram tastatura numerica pe telefon. */}
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                aria-label="Preț minim"
                min={minPrice}
                max={filters.priceRange.max}
                value={filters.priceRange.min}
                onChange={(event) => handlePriceChange("min", event.target.value)}
                className="w-full min-w-0 rounded-xl border border-cinstit-brown/10 bg-white px-2.5 py-2 text-[0.95rem] font-semibold text-cinstit-brown tabular-nums focus:outline-none focus:ring-2 focus:ring-cinstit-brown/25 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <span className="shrink-0 font-bold text-cinstit-brown">-</span>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Preț maxim"
                min={filters.priceRange.min}
                max={maxPrice}
                value={filters.priceRange.max}
                onChange={(event) => handlePriceChange("max", event.target.value)}
                className="w-full min-w-0 rounded-xl border border-cinstit-brown/10 bg-white px-2.5 py-2 text-[0.95rem] font-semibold text-cinstit-brown tabular-nums focus:outline-none focus:ring-2 focus:ring-cinstit-brown/25 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <button
          onClick={() => toggleSection("productState")}
          className="mb-3 flex w-full items-center justify-between text-left text-lg font-semibold text-cinstit-brown"
        >
          <span>Tip produs</span>
            {isSectionExpanded("productState") ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </button>
        {isSectionExpanded("productState") && (
          <div className="space-y-2 rounded-2xl border border-cinstit-brown/8 bg-cinstit-secondary/55 p-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl p-2 transition-colors hover:bg-cinstit-main/35">
              <input
                type="checkbox"
                checked={filters.onlyNew}
                onChange={() => handleToggleFlag("onlyNew")}
                className="h-5 w-5 accent-cinstit-brown"
              />
              <span className="text-base font-semibold text-cinstit-brown">
                Produse noi
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl p-2 transition-colors hover:bg-cinstit-main/35">
              <input
                type="checkbox"
                checked={filters.onlyTop}
                onChange={() => handleToggleFlag("onlyTop")}
                className="h-5 w-5 accent-cinstit-brown"
              />
              <span className="text-base font-semibold text-cinstit-brown">
                Produse Top
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl p-2 transition-colors hover:bg-cinstit-main/35">
              <input
                type="checkbox"
                checked={filters.onlyDiscounted}
                onChange={() => handleToggleFlag("onlyDiscounted")}
                className="h-5 w-5 accent-cinstit-brown"
              />
              <span className="text-base font-semibold text-cinstit-brown">
                Produse la reducere
              </span>
            </label>
          </div>
        )}
      </div>

      {showSubcategoryFilter && availableSubcategories.length > 0 && (
        <div>
          <button
            onClick={() => toggleSection("subcategories")}
            className="mb-2 flex w-full items-center justify-between text-left text-lg font-semibold text-cinstit-brown"
          >
            <span>Subcategorii</span>
            {isSectionExpanded("subcategories") ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </button>
          {isSectionExpanded("subcategories") && (
            <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-2xl border border-cinstit-brown/8 bg-cinstit-secondary/55 p-2.5">
              {availableSubcategories.map((subcategory) => (
                <label
                  key={subcategory.slug}
                  className="flex cursor-pointer items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-cinstit-main/35"
                >
                  <input
                    type="checkbox"
                    checked={filters.subcategories.includes(subcategory.slug)}
                    onChange={() => handleSubcategoryToggle(subcategory.slug)}
                    className="h-4 w-4 accent-cinstit-brown"
                  />
                  <span className="text-sm font-semibold text-cinstit-brown">{subcategory.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {availableBrands.length > 0 && (
        <div>
          <button
            onClick={() => toggleSection("brand")}
            className="mb-3 flex w-full items-center justify-between text-left text-lg font-semibold text-cinstit-brown"
          >
            <span>Brand</span>
            {isSectionExpanded("brand") ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
          {isSectionExpanded("brand") && (
            <div className="max-h-64 space-y-2 overflow-y-auto rounded-2xl border border-cinstit-brown/8 bg-cinstit-secondary/55 p-3">
              {availableBrands.map((brand) => (
                <label
                  key={brand.name}
                  className="flex cursor-pointer items-center gap-2 rounded-xl p-2 transition-colors hover:bg-cinstit-main/35"
                >
                  <input
                    type="checkbox"
                    checked={filters.brands.includes(brand.name)}
                    onChange={() => handleBrandToggle(brand.name)}
                    className="w-5 h-5 accent-cinstit-brown"
                  />
                  <span className="text-base font-semibold text-cinstit-brown">{brand.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {showAttributeFilters && availableAttributes.map((attribute) => {
        const sectionKey = `attribute-${attribute.id}`;
        const isExpanded = isSectionExpanded(sectionKey);

        return (
          <div key={attribute.id}>
            <button
              onClick={() => toggleSection(sectionKey)}
              className="mb-3 flex w-full items-center justify-between text-left text-lg font-semibold text-cinstit-brown"
            >
              <span>{attribute.name}</span>
              {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>

            {isExpanded && attribute.valueType !== "number" && (
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-2xl border border-cinstit-brown/8 bg-cinstit-secondary/55 p-3">
                {attribute.values.map((value) => {
                  const isChecked = (filters.attributeValues[attribute.id] ?? []).includes(value.id);
                  const colorHex = attribute.valueType === "color" ? normalizeColorHex(value.value) : null;

                  return (
                    <label
                      key={value.id}
                      className="flex cursor-pointer items-center gap-2 rounded-xl p-2 transition-colors hover:bg-cinstit-main/35"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleAttributeValueToggle(attribute.id, value.id)}
                        className="w-5 h-5 accent-cinstit-brown"
                      />
                      {colorHex && (
                        <span
                          className="w-5 h-5 rounded-full border border-cinstit-browndeschis"
                          style={{ backgroundColor: colorHex }}
                        />
                      )}
                      <span className="text-base font-semibold text-cinstit-brown">{value.label}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {isExpanded && attribute.valueType === "number" && attribute.range && (
              <div className="space-y-4 overflow-hidden rounded-2xl border border-cinstit-brown/8 bg-cinstit-secondary/55 p-4">
                <div className="px-1">
                  <div className="relative h-2 rounded-full bg-cinstit-main/70">
                    <div
                      className="absolute h-full rounded-full bg-cinstit-brown"
                      style={{
                        left: `${(((filters.attributeRanges[attribute.id]?.min ?? attribute.range.min) - attribute.range.min) /
                          Math.max(attribute.range.max - attribute.range.min, 1)) * 100}%`,
                        right: `${100 -
                          (((filters.attributeRanges[attribute.id]?.max ?? attribute.range.max) - attribute.range.min) /
                            Math.max(attribute.range.max - attribute.range.min, 1)) *
                            100}%`,
                      }}
                    />
                    <input
                      type="range"
                      min={attribute.range.min}
                      max={attribute.range.max}
                      value={filters.attributeRanges[attribute.id]?.min ?? attribute.range.min}
                      onChange={(event) =>
                        handleAttributeRangeChange(attribute.id, "min", event.target.value)
                      }
                      className="absolute h-2 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-cinstit-secondary [&::-webkit-slider-thumb]:bg-cinstit-brown [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-cinstit-secondary [&::-moz-range-thumb]:bg-cinstit-brown"
                    />
                    <input
                      type="range"
                      min={attribute.range.min}
                      max={attribute.range.max}
                      value={filters.attributeRanges[attribute.id]?.max ?? attribute.range.max}
                      onChange={(event) =>
                        handleAttributeRangeChange(attribute.id, "max", event.target.value)
                      }
                      className="absolute h-2 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-cinstit-secondary [&::-webkit-slider-thumb]:bg-cinstit-brown [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-cinstit-secondary [&::-moz-range-thumb]:bg-cinstit-brown"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={filters.attributeRanges[attribute.id]?.min ?? attribute.range.min}
                    onChange={(event) =>
                      handleAttributeRangeChange(attribute.id, "min", event.target.value)
                    }
                    className="w-full rounded-xl border border-cinstit-brown/10 bg-white px-3 py-2 text-cinstit-brown font-semibold focus:outline-none focus:ring-2 focus:ring-cinstit-brown/25"
                  />
                  <span className="text-cinstit-brown font-bold">-</span>
                  <input
                    type="number"
                    value={filters.attributeRanges[attribute.id]?.max ?? attribute.range.max}
                    onChange={(event) =>
                      handleAttributeRangeChange(attribute.id, "max", event.target.value)
                    }
                    className="w-full rounded-xl border border-cinstit-brown/10 bg-white px-3 py-2 text-cinstit-brown font-semibold focus:outline-none focus:ring-2 focus:ring-cinstit-brown/25"
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button
        onClick={() =>
          onFiltersChange({
            priceRange: { min: minPrice, max: maxPrice },
            brands: [],
            subcategories: [],
            onlyNew: false,
            onlyTop: false,
            onlyDiscounted: false,
            attributeValues: {},
            attributeRanges: {},
          })
        }
        className="mt-5 inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full bg-cinstit-brown px-4 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35"
      >
        Sterge filtre
      </button>
      </div>
    </div>
  );
};

export default FilterSidebar;
