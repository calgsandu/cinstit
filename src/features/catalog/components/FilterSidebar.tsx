"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import type {
  CategoryAttributeDefinition,
  CategoryBrandOption,
} from "@/features/catalog/components/CategoryPageClient";

const DEFAULT_VISIBLE_FILTER_SECTIONS = 5;
// Subcategoriile importate au pana la ~50 de atribute si branduri cu sute
// de valori; fara plafon panoul trecea de 4000px.
const VISIBLE_OPTIONS = 6;
const VISIBLE_ATTRIBUTES = 6;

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
  showAttributeFilters?: boolean;
  availableAttributes: CategoryAttributeDefinition[];
  onFiltersChange: (filters: Filters) => void;
  minPrice: number;
  maxPrice: number;
  // Implicit e panoul din sidebar; foaia de pe mobil are deja fundal.
  className?: string;
}

const normalizeColorHex = (value?: string | null) => {
  const input = value?.trim();
  if (!input) return null;
  const withHash = input.startsWith("#") ? input : `#${input}`;
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash)
    ? withHash.toUpperCase()
    : null;
};

// Numele din import vin ca „Adâncime {cm}".
const displayAttributeName = (name: string) => name.replace(/\s*\{([^}]*)\}/g, " ($1)");

const attributeCoverage = (attribute: CategoryAttributeDefinition) =>
  attribute.values.reduce((sum, value) => sum + value.count, 0);

const SLIDER_CLASS =
  "pointer-events-none absolute h-2 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-cinstit-secondary [&::-webkit-slider-thumb]:bg-cinstit-brown [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-cinstit-secondary [&::-moz-range-thumb]:bg-cinstit-brown";

// Sagetile de spinner plus padding-ul mancau ~45px din camp, iar preturile
// de 6 cifre se taiau. Le scoatem si pastram tastatura numerica pe telefon.
const NUMBER_INPUT_CLASS =
  "w-full min-w-0 rounded-lg border border-cinstit-brown/10 bg-white px-2.5 py-1.5 text-sm font-semibold text-cinstit-brown tabular-nums focus:outline-none focus:ring-2 focus:ring-cinstit-brown/25 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const FilterSection = ({
  title,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) => (
  <section className="border-t border-cinstit-brown/8 first:border-t-0">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="flex w-full items-center justify-between gap-3 py-3 text-left text-[0.95rem] font-semibold text-cinstit-brown"
    >
      <span>{title}</span>
      <ChevronDown
        className={`h-4 w-4 shrink-0 text-cinstit-browndeschis transition-transform ${expanded ? "rotate-180" : ""}`}
      />
    </button>
    {expanded && <div className="pb-3">{children}</div>}
  </section>
);

type FilterOption = { key: string; label: string; checked: boolean; swatch?: string | null };

const OptionList = ({
  options,
  onToggle,
}: {
  options: FilterOption[];
  onToggle: (key: string) => void;
}) => {
  const [showAll, setShowAll] = useState(false);
  // Un singur rand ascuns nu merita un buton in locul lui.
  const canCollapse = options.length > VISIBLE_OPTIONS + 1;
  const visible =
    showAll || !canCollapse
      ? options
      : options.filter((option, index) => index < VISIBLE_OPTIONS || option.checked);

  return (
    <div>
      <div className={showAll ? "max-h-72 overflow-y-auto overscroll-contain" : undefined}>
        {visible.map((option) => (
          <label
            key={option.key}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-sm font-medium text-cinstit-brown transition-colors hover:bg-cinstit-main/35"
          >
            <input
              type="checkbox"
              checked={option.checked}
              onChange={() => onToggle(option.key)}
              className="h-4 w-4 shrink-0 accent-cinstit-brown"
            />
            {option.swatch && (
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-cinstit-brown/20"
                style={{ backgroundColor: option.swatch }}
              />
            )}
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        ))}
      </div>
      {canCollapse && (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="mt-1 px-1.5 text-sm font-semibold text-cinstit-browndeschis underline-offset-4 hover:text-cinstit-brown hover:underline"
        >
          {showAll ? "Arată mai puține" : `Arată toate (${options.length})`}
        </button>
      )}
    </div>
  );
};

// Valoarea se aplica la blur/Enter: aplicata la fiecare tasta, „1200" era
// taiat la minim deja de la „1" si nu se putea scrie.
const NumberField = ({
  label,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (rawValue: string) => void;
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft.trim() !== "") onCommit(draft);
    setDraft(null);
  };

  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      min={min}
      max={max}
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
      }}
      className={NUMBER_INPUT_CLASS}
    />
  );
};

const RangeFilter = ({
  label,
  bounds,
  value,
  onChange,
}: {
  label: string;
  bounds: { min: number; max: number };
  value: { min: number; max: number };
  onChange: (type: "min" | "max", rawValue: string) => void;
}) => {
  const span = Math.max(bounds.max - bounds.min, 1);

  return (
    <div className="space-y-3 pt-1">
      <div className="relative mx-2 h-2 rounded-full bg-cinstit-main/70">
        <div
          className="absolute h-full rounded-full bg-cinstit-brown"
          style={{
            left: `${((value.min - bounds.min) / span) * 100}%`,
            right: `${100 - ((value.max - bounds.min) / span) * 100}%`,
          }}
        />
        <input
          type="range"
          aria-label={`${label} minim`}
          min={bounds.min}
          max={bounds.max}
          value={value.min}
          onChange={(event) => {
            if (Number(event.target.value) <= value.max) onChange("min", event.target.value);
          }}
          className={SLIDER_CLASS}
        />
        <input
          type="range"
          aria-label={`${label} maxim`}
          min={bounds.min}
          max={bounds.max}
          value={value.max}
          onChange={(event) => {
            if (Number(event.target.value) >= value.min) onChange("max", event.target.value);
          }}
          className={SLIDER_CLASS}
        />
      </div>
      <div className="flex items-center gap-2">
        <NumberField
          label={`${label} minim`}
          min={bounds.min}
          max={value.max}
          value={value.min}
          onCommit={(rawValue) => onChange("min", rawValue)}
        />
        <span className="shrink-0 text-cinstit-browndeschis">–</span>
        <NumberField
          label={`${label} maxim`}
          min={value.min}
          max={bounds.max}
          value={value.max}
          onCommit={(rawValue) => onChange("max", rawValue)}
        />
      </div>
    </div>
  );
};

const FilterSidebar = ({
  filters,
  availableBrands,
  showAttributeFilters = true,
  availableAttributes,
  onFiltersChange,
  minPrice,
  maxPrice,
  className = "rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-4 py-1 sm:px-5",
}: FilterSidebarProps) => {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [showAllAttributes, setShowAllAttributes] = useState(false);

  const attributeById = useMemo(
    () => new Map(availableAttributes.map((attribute) => [attribute.id, attribute])),
    [availableAttributes],
  );

  // Atributele pe care le au cele mai multe produse filtreaza cel mai util,
  // deci urca sus; restul stau in spatele „Mai multe filtre".
  const rankedAttributes = useMemo(
    () => [...availableAttributes].sort((a, b) => attributeCoverage(b) - attributeCoverage(a)),
    [availableAttributes],
  );

  const defaultExpandedSections = useMemo(() => {
    const orderedSections = ["price", "productState"];

    if (availableBrands.length > 0) {
      orderedSections.push("brand");
    }

    if (showAttributeFilters) {
      for (const attribute of rankedAttributes) {
        orderedSections.push(`attribute-${attribute.id}`);
      }
    }

    return new Set(orderedSections.slice(0, DEFAULT_VISIBLE_FILTER_SECTIONS));
  }, [
    rankedAttributes,
    availableBrands.length,
    showAttributeFilters,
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

  const visibleAttributes = showAttributeFilters
    ? rankedAttributes.filter(
        (attribute, index) =>
          showAllAttributes ||
          index < VISIBLE_ATTRIBUTES ||
          hasActiveFilters.has(`attribute-${attribute.id}`),
      )
    : [];
  const hiddenAttributeCount = showAttributeFilters
    ? rankedAttributes.filter(
        (attribute, index) =>
          index >= VISIBLE_ATTRIBUTES && !hasActiveFilters.has(`attribute-${attribute.id}`),
      ).length
    : 0;

  return (
    <div className={className}>
      {hasActiveFilters.size > 0 && (
        <button
          type="button"
          onClick={() =>
            onFiltersChange({
              priceRange: { min: minPrice, max: maxPrice },
              brands: [],
              // Subcategoria e navigatie (chips-urile de sus), nu filtru de sters.
              subcategories: filters.subcategories,
              onlyNew: false,
              onlyTop: false,
              onlyDiscounted: false,
              attributeValues: {},
              attributeRanges: {},
            })
          }
          className="mt-3 text-sm font-semibold text-cinstit-browndeschis underline underline-offset-4 hover:text-cinstit-brown"
        >
          Șterge filtrele
        </button>
      )}

      <div>
        <FilterSection
          title="Preț"
          expanded={isSectionExpanded("price")}
          onToggle={() => toggleSection("price")}
        >
          <RangeFilter
            label="Preț"
            bounds={{ min: minPrice, max: maxPrice }}
            value={filters.priceRange}
            onChange={handlePriceChange}
          />
        </FilterSection>

        <FilterSection
          title="Tip produs"
          expanded={isSectionExpanded("productState")}
          onToggle={() => toggleSection("productState")}
        >
          <OptionList
            options={[
              { key: "onlyNew", label: "Produse noi", checked: filters.onlyNew },
              { key: "onlyTop", label: "Produse Top", checked: filters.onlyTop },
              { key: "onlyDiscounted", label: "La reducere", checked: filters.onlyDiscounted },
            ]}
            onToggle={(key) => handleToggleFlag(key as "onlyNew" | "onlyTop" | "onlyDiscounted")}
          />
        </FilterSection>

        {availableBrands.length > 0 && (
          <FilterSection
            title="Brand"
            expanded={isSectionExpanded("brand")}
            onToggle={() => toggleSection("brand")}
          >
            <OptionList
              options={availableBrands.map((brand) => ({
                key: brand.name,
                label: brand.name,
                checked: filters.brands.includes(brand.name),
              }))}
              onToggle={handleBrandToggle}
            />
          </FilterSection>
        )}

        {visibleAttributes.map((attribute) => {
          const sectionKey = `attribute-${attribute.id}`;
          const title = displayAttributeName(attribute.name);

          return (
            <FilterSection
              key={attribute.id}
              title={title}
              expanded={isSectionExpanded(sectionKey)}
              onToggle={() => toggleSection(sectionKey)}
            >
              {attribute.valueType === "number" && attribute.range ? (
                <RangeFilter
                  label={title}
                  bounds={attribute.range}
                  value={filters.attributeRanges[attribute.id] ?? attribute.range}
                  onChange={(type, rawValue) =>
                    handleAttributeRangeChange(attribute.id, type, rawValue)
                  }
                />
              ) : (
                <OptionList
                  options={attribute.values.map((value) => ({
                    key: value.id,
                    label: value.label,
                    checked: (filters.attributeValues[attribute.id] ?? []).includes(value.id),
                    swatch:
                      attribute.valueType === "color" ? normalizeColorHex(value.value) : null,
                  }))}
                  onToggle={(valueId) => handleAttributeValueToggle(attribute.id, valueId)}
                />
              )}
            </FilterSection>
          );
        })}

        {hiddenAttributeCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAllAttributes((prev) => !prev)}
            className="w-full border-t border-cinstit-brown/8 py-3 text-left text-sm font-semibold text-cinstit-browndeschis hover:text-cinstit-brown"
          >
            {showAllAttributes ? "Mai puține filtre" : `Mai multe filtre (${hiddenAttributeCount})`}
          </button>
        )}
      </div>
    </div>
  );
};

export default FilterSidebar;
