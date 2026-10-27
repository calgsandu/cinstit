"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Filter, LoaderCircle } from "lucide-react";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import BrandLogoStrip from "@/features/catalog/components/BrandLogoStrip";
import FilterSidebar, { type Filters } from "@/features/catalog/components/FilterSidebar";
import SortControls, { type SortOption } from "@/features/catalog/components/SortControls";
import { ProductCard } from "@/features/catalog";
import {
  buildCategoryQueryHref,
  type CategoryQueryState,
} from "@/features/catalog/category-query-state";
import { shouldPrioritizeCategoryProductCard } from "@/features/catalog/product-card-priority";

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
  inStock?: boolean;
  slug: string;
  isTop: boolean;
  createdAt?: string;
  brand: string;
  subcategorySlug: string | null;
  attributes: CategoryProductAttribute[];
};

export type CategoryBrandOption = {
  name: string;
  logoUrl?: string | null;
};

export type CategoryPageInitialData = {
  category: {
    slug: string;
    label: string;
    subcategories: Array<{ slug: string; label: string }>;
  };
  fixedSubcategorySlug?: string;
  products: CategoryProductCard[];
  brands: CategoryBrandOption[];
  minPrice: number;
  maxPrice: number;
  attributes: CategoryAttributeDefinition[];
  attributesBySubcategory: Record<string, string[]>;
  serverListing?: {
    query: CategoryQueryState;
    totalProducts: number;
    totalPages: number;
    page: number;
  };
};

type CategoryPageClientProps = {
  data: CategoryPageInitialData;
  initialFilters?: Partial<Filters>;
  headerContent?: {
    breadcrumbItems?: Array<{ label: string; href?: string }>;
    title?: string;
    titleClassName?: string;
    description?: string;
    resultsCountLabel?: string;
    emptyTitle?: string;
    showBrandStrip?: boolean;
    heroContent?: ReactNode;
  };
};

// Divisible by 2, 3 and 4, adica exact cele trei latimi de grila. Grila se
// opreste la 4 coloane: la 5 cardul coboara sub ~220px si titlul de doua
// randuri plus pretul nu mai incap confortabil.
const PRODUCTS_PER_PAGE = 24;
// Desktop subcategory pills shown before the "Vezi toate" toggle. Mobile
// scrolls through all of them horizontally instead.
const SUBCATEGORY_PREVIEW_COUNT = 6;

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

export default function CategoryPageClient({
  data,
  initialFilters,
  headerContent,
}: CategoryPageClientProps) {
  const router = useRouter();
  const [isNavigationPending, startNavigation] = useTransition();
  const serverListing = data.serverListing;
  const hasFixedSubcategory = Boolean(data.fixedSubcategorySlug);
  const showDetailedAttributeFilters =
    !serverListing ||
    hasFixedSubcategory ||
    serverListing.query.subcategories.length > 0;
  const fixedSubcategoryLabel = useMemo(
    () =>
      data.fixedSubcategorySlug
        ? data.category.subcategories.find(
            (subcategory) => subcategory.slug === data.fixedSubcategorySlug,
          )?.label
        : undefined,
    [data.category.subcategories, data.fixedSubcategorySlug],
  );
  const filtersFromListing = (): Filters => ({
    brands: serverListing?.query.brands ?? [],
    subcategories: serverListing?.query.subcategories ?? [],
    onlyNew: serverListing?.query.onlyNew ?? false,
    onlyTop: serverListing?.query.onlyTop ?? false,
    onlyDiscounted: serverListing?.query.onlyDiscounted ?? false,
    attributeValues: serverListing?.query.attributeValues ?? {},
    attributeRanges: serverListing?.query.attributeRanges ?? {},
    ...initialFilters,
    priceRange:
      initialFilters?.priceRange ??
      {
        min: serverListing?.query.minPrice ?? data.minPrice,
        max: serverListing?.query.maxPrice ?? data.maxPrice,
      },
  });
  const [filters, setFilters] = useState<Filters>(filtersFromListing);
  const [sortBy, setSortBy] = useState<SortOption>(
    serverListing?.query.sort ?? "recommended",
  );
  const [currentPage, setCurrentPage] = useState(serverListing?.page ?? 1);
  // Componenta nu se mai remonteaza la fiecare filtru (panoul isi pierdea
  // scroll-ul si sectiunile deschise), deci starea se aliniaza aici cu
  // raspunsul serverului.
  const listingKey = JSON.stringify([serverListing?.query, data.minPrice, data.maxPrice]);
  const [syncedListingKey, setSyncedListingKey] = useState(listingKey);
  if (serverListing && syncedListingKey !== listingKey) {
    setSyncedListingKey(listingKey);
    setFilters(filtersFromListing());
    setSortBy(serverListing.query.sort ?? "recommended");
    setCurrentPage(serverListing.page ?? 1);
  }
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showAllSubcategories, setShowAllSubcategories] = useState(false);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const navigationTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [navigationQueued, setNavigationQueued] = useState(false);
  useEffect(() => () => clearTimeout(navigationTimer.current), []);

  const navigateServerListing = (
    nextFilters: Filters,
    nextSort: SortOption,
    nextPage: number,
  ) => {
    if (!serverListing) return;
    const nextQuery: CategoryQueryState = {
      page: nextPage,
      sort: nextSort,
      subcategories: nextFilters.subcategories,
      brands: nextFilters.brands,
      onlyNew: nextFilters.onlyNew,
      onlyTop: nextFilters.onlyTop,
      onlyDiscounted: nextFilters.onlyDiscounted,
      minPrice:
        nextFilters.priceRange.min === data.minPrice
          ? undefined
          : nextFilters.priceRange.min,
      maxPrice:
        nextFilters.priceRange.max === data.maxPrice
          ? undefined
          : nextFilters.priceRange.max,
      attributeValues: nextFilters.attributeValues,
      attributeRanges: nextFilters.attributeRanges,
    };
    startNavigation(() => {
      router.push(buildCategoryQueryHref(data.category.slug, nextQuery), {
        scroll: false,
      });
    });
  };

  // Change page and jump back to the top of the results list.
  const goToPage = (page: number) => {
    if (serverListing) {
      setCurrentPage(page);
      navigateServerListing(filters, sortBy, page);
      resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setCurrentPage(page);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateFilters = (next: SetStateAction<Filters>) => {
    const nextFilters = typeof next === "function" ? next(filters) : next;
    setCurrentPage(1);
    setFilters(nextFilters);
    if (serverListing) {
      // Bifa se vede imediat; cererea pleaca abia cand utilizatorul se
      // opreste, altfel sliderul de pret facea o navigare la fiecare pixel.
      clearTimeout(navigationTimer.current);
      setNavigationQueued(true);
      navigationTimer.current = setTimeout(() => {
        setNavigationQueued(false);
        navigateServerListing(nextFilters, sortBy, 1);
      }, 350);
    }
  };

  const handleSortChange = (nextSort: SortOption) => {
    if (serverListing) {
      setSortBy(nextSort);
      navigateServerListing(filters, nextSort, 1);
      return;
    }
    setCurrentPage(1);
    setSortBy(nextSort);
  };

  const subcategoriesForAttributes = useMemo(() => {
    if (data.fixedSubcategorySlug) return [data.fixedSubcategorySlug];
    return filters.subcategories;
  }, [data.fixedSubcategorySlug, filters.subcategories]);

  const contextualProducts = useMemo(() => {
    if (subcategoriesForAttributes.length === 0) return data.products;
    return data.products.filter((product) =>
      product.subcategorySlug !== null && subcategoriesForAttributes.includes(product.subcategorySlug),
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
    if (serverListing) return data.attributes;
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
    serverListing,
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
    if (serverListing) return data.products;
    const activeSubcategories = data.fixedSubcategorySlug
      ? [data.fixedSubcategorySlug]
      : normalizedFilters.subcategories;

    return data.products.filter((product) => {
      if (activeSubcategories.length > 0 && (product.subcategorySlug === null || !activeSubcategories.includes(product.subcategorySlug))) {
        return false;
      }

      if (normalizedFilters.onlyNew && !product.isNew) {
        return false;
      }

      if (normalizedFilters.onlyTop && !product.isTop) {
        return false;
      }

      if (normalizedFilters.onlyDiscounted && !product.isDiscounted) {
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
  }, [data.fixedSubcategorySlug, data.products, normalizedFilters, serverListing]);

  const sortedProducts = useMemo(() => {
    if (serverListing) return filteredProducts;
    const sorted = [...filteredProducts];

    switch (sortBy) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort(
          (a, b) =>
            Number(b.isNew) - Number(a.isNew) ||
            new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
        );
        break;
      case "popular":
        sorted.sort((a, b) => Number(b.isTop) - Number(a.isTop));
        break;
    }

    // Epuizatele raman la final si dupa o sortare dupa pret.
    return [
      ...sorted.filter((item) => item.inStock !== false),
      ...sorted.filter((item) => item.inStock === false),
    ];
  }, [filteredProducts, serverListing, sortBy]);

  const totalPages =
    serverListing?.totalPages ??
    Math.max(1, Math.ceil(sortedProducts.length / PRODUCTS_PER_PAGE));
  const safeCurrentPage = serverListing?.page ?? Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    if (serverListing) return sortedProducts;
    const startIndex = (safeCurrentPage - 1) * PRODUCTS_PER_PAGE;
    return sortedProducts.slice(startIndex, startIndex + PRODUCTS_PER_PAGE);
  }, [safeCurrentPage, serverListing, sortedProducts]);

  const totalResultCount = serverListing?.totalProducts ?? sortedProducts.length;

  const visibleRangeStart =
    totalResultCount === 0 ? 0 : (safeCurrentPage - 1) * PRODUCTS_PER_PAGE + 1;
  const visibleRangeEnd =
    totalResultCount === 0
      ? 0
      : Math.min(safeCurrentPage * PRODUCTS_PER_PAGE, totalResultCount);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages] as const;
    }

    if (safeCurrentPage >= totalPages - 3) {
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ] as const;
    }

    return [
      1,
      "...",
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      "...",
      totalPages,
    ] as const;
  }, [safeCurrentPage, totalPages]);

  const handleRemoveFilter = (type: keyof Filters, value: string) => {
    if (type === "priceRange") {
      updateFilters((prev) => ({
        ...prev,
        priceRange: { min: data.minPrice, max: data.maxPrice },
      }));
      return;
    }

    if (type === "attributeValues") {
      const [attributeId, valueId] = value.split(":");
      if (!attributeId || !valueId) return;

      updateFilters((prev) => {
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
      updateFilters((prev) => {
        const nextRanges = { ...prev.attributeRanges };
        delete nextRanges[attributeId];
        return {
          ...prev,
          attributeRanges: nextRanges,
        };
      });
      return;
    }

    if (type === "onlyNew" || type === "onlyTop" || type === "onlyDiscounted") {
      updateFilters((prev) => ({
        ...prev,
        [type]: false,
      }));
      return;
    }

    updateFilters((prev) => ({
      ...prev,
      [type]: (prev[type] as string[]).filter((item) => item !== value),
    }));
  };

  const breadcrumbItems =
    headerContent?.breadcrumbItems ??
    [
      { label: "Acasa", href: "/" },
      { label: "Categorii", href: "/#categorii" },
      ...(fixedSubcategoryLabel
        ? [
            { label: data.category.label, href: `/categorie/${data.category.slug}` },
            { label: fixedSubcategoryLabel },
          ]
        : [{ label: data.category.label }]),
    ];

  const headerTitle = headerContent?.title ?? fixedSubcategoryLabel ?? data.category.label;
  const headerTitleClassName = headerContent?.titleClassName ?? "";
  const emptyTitle =
    headerContent?.emptyTitle ?? "Nu am găsit produse care să corespundă criteriilor tale";
  // ponytail: brand strip hidden for now (looks off); flip back to
  // `headerContent?.showBrandStrip ?? true` to restore.
  const showBrandStrip = false;
  const heroContent = headerContent?.heroContent;

  // Paginarea serverului iese ca <a href="?page=N">: altfel produsele de dupa
  // primele 24 nu aveau niciun link intern, doar intrarea din sitemap.
  const pageControl = (
    page: number,
    {
      disabled = false,
      className,
      ariaLabel,
      current = false,
    }: { disabled?: boolean; className: string; ariaLabel?: string; current?: boolean },
    children: ReactNode,
  ) =>
    serverListing && !disabled && !current ? (
      <Link
        key={`page-${page}-${ariaLabel ?? ""}`}
        href={buildCategoryQueryHref(data.category.slug, { ...serverListing.query, page })}
        scroll={false}
        aria-label={ariaLabel}
        onClick={() => {
          setCurrentPage(page);
          resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        className={className}
      >
        {children}
      </Link>
    ) : (
      <button
        key={`page-${page}-${ariaLabel ?? ""}`}
        type="button"
        onClick={() => goToPage(page)}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-current={current ? "page" : undefined}
        className={className}
      >
        {children}
      </button>
    );

  return (
    <MotionProvider>
      {/* overflow-x-clip, nu overflow-hidden: `hidden` face din wrapper un
          container de scroll si anuleaza `position: sticky` pe sidebar-ul de
          filtre, care ramanea sus si lasa o coloana goala pe toata pagina.
          `clip` taie la fel decorul lateral, fara sa strice sticky. */}
      <div
        className={`relative min-h-screen overflow-x-clip bg-cinstit-secondary transition-opacity ${
          isNavigationPending ? "opacity-70" : ""
        }`}
        aria-busy={isNavigationPending}
      >
      <div className="pointer-events-none absolute left-[3%] top-[22rem] h-16 w-16 rounded-full border-[8px] border-cinstit-main/18" />
      <div className="pointer-events-none absolute right-[6%] top-[34rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />
      <div className="pattern-confetti pointer-events-none absolute left-[5%] top-[32rem] h-16 w-16 rounded-[1.25rem] opacity-45" />
      <div className="pattern-confetti pointer-events-none absolute right-[8%] top-[56rem] h-20 w-20 rounded-[1.5rem] opacity-40" />
      <div className="pointer-events-none absolute left-[8%] bottom-[28rem] h-3 w-14 rounded-full bg-cinstit-main/34" />
      <div className="pointer-events-none absolute right-[10%] bottom-[22rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pointer-events-none absolute left-[6%] bottom-[10rem] h-4 w-4 rounded-full bg-cinstit-blue/20" />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute right-[9%] top-[44rem] h-8 w-20 text-cinstit-red/32"
      >
        <path
          d="M12 48c20-26 42-26 64 0s44 26 64 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[10%] bottom-[18rem] h-10 w-10 text-cinstit-main/48"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>
      <div className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="pointer-events-none absolute left-[4%] top-16 h-14 w-14 rounded-full border-[8px] border-cinstit-main/26" />
        <div className="pointer-events-none absolute left-[8%] bottom-10 h-12 w-12 rounded-full bg-cinstit-blue/8" />
        <div className="pointer-events-none absolute right-[9%] bottom-12 h-4 w-4 rounded-full bg-cinstit-blue/28" />
        <div className="pattern-confetti pointer-events-none absolute left-[10%] bottom-10 h-16 w-16 rounded-[1.25rem] opacity-45" />
        <svg
          aria-hidden="true"
          viewBox="0 0 200 80"
          className="pointer-events-none absolute right-[8%] bottom-10 h-8 w-20 text-cinstit-red/35"
        >
          <path
            d="M12 48c20-26 42-26 64 0s44 26 64 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>

        <div className="site-container relative pt-8 pb-1 sm:pt-10 sm:pb-2 md:pt-12 md:pb-3">
          <Reveal>
            <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            {breadcrumbItems.map((item, index) => (
              <span key={`${item.label}-${index}`} className="contents">
                {item.href ? (
                  <Link href={item.href} className="transition-colors hover:text-cinstit-brown">
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-bold text-cinstit-brown">{item.label}</span>
                )}
                {index < breadcrumbItems.length - 1 ? (
                  <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
                ) : null}
              </span>
            ))}
            </nav>
          </Reveal>

          {heroContent ? (
            <Reveal delay={0.06}>{heroContent}</Reveal>
          ) : (
            <Reveal delay={0.06} className="max-w-[58rem] space-y-5">
              <h1
                className={`display-title ${headerTitleClassName}`}
              >
                {headerTitle}
              </h1>

            </Reveal>
          )}

          {/* Subcategoriile sunt navigatie, nu filtru, deci apar si pe telefon:
              acolo sunt un carusel orizontal cu toate optiunile. Pe desktop
              raman 6 + comutatorul „vezi toate", ca o categorie cu 29 de
              subcategorii sa nu ocupe doua randuri intregi. */}
          {(serverListing || !hasFixedSubcategory) &&
            data.category.subcategories.length > 0 && (
            <Reveal
              delay={0.1}
              className="mt-5 -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
            >
              {data.category.subcategories.map((subcategory, index) => {
                const isSelected = serverListing
                  ? data.fixedSubcategorySlug === subcategory.slug
                  : filters.subcategories.includes(subcategory.slug);
                const hiddenOnDesktop =
                  !showAllSubcategories &&
                  index >= SUBCATEGORY_PREVIEW_COUNT &&
                  !isSelected;
                const className = `inline-flex min-h-[2.5rem] shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 md:shrink ${
                  hiddenOnDesktop ? "md:hidden" : ""
                } ${
                  isSelected
                    ? "border-cinstit-brown bg-cinstit-highlight/45 text-cinstit-brown"
                    : "border-cinstit-brown/10 bg-white/65 text-cinstit-brown hover:border-cinstit-brown/30 hover:bg-white"
                }`;
                // Pe categorii sunt linkuri reale: fiecare subcategorie are
                // pagina ei indexabila, iar crawlerul o gaseste doar prin href.
                // Listarile fara server (produse-top) raman filtru local.
                return serverListing ? (
                  <Link
                    key={subcategory.slug}
                    href={
                      isSelected
                        ? `/categorie/${data.category.slug}`
                        : `/categorie/${data.category.slug}/${subcategory.slug}`
                    }
                    aria-current={isSelected ? "page" : undefined}
                    className={className}
                  >
                    {subcategory.label}
                  </Link>
                ) : (
                  <button
                    key={subcategory.slug}
                    type="button"
                    onClick={() => {
                      updateFilters((prev) => ({
                        ...prev,
                        subcategories: isSelected ? [] : [subcategory.slug],
                      }));
                    }}
                    className={className}
                  >
                    {subcategory.label}
                  </button>
                );
              })}
              {data.category.subcategories.length > SUBCATEGORY_PREVIEW_COUNT && (
                <button
                  type="button"
                  onClick={() => setShowAllSubcategories((prev) => !prev)}
                  className="hidden min-h-[2.5rem] shrink-0 items-center whitespace-nowrap rounded-full px-1 text-sm font-bold text-cinstit-brown underline decoration-cinstit-main decoration-2 underline-offset-4 transition hover:decoration-cinstit-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 md:inline-flex"
                >
                  {showAllSubcategories
                    ? "Vezi mai puține"
                    : `Toate (${data.category.subcategories.length})`}
                </button>
              )}
            </Reveal>
          )}
        </div>
      </div>

      <div className="site-container pt-0 pb-3 md:pb-14">
        {showBrandStrip && data.brands.length > 0 && (
          <div className="mb-6 md:mb-8">
            <BrandLogoStrip
              brands={data.brands}
              activeBrands={normalizedFilters.brands}
              onBrandSelect={(brandName) =>
                updateFilters((prev) => ({
                  ...prev,
                  brands: prev.brands.includes(brandName) ? [] : [brandName],
                }))
              }
            />
          </div>
        )}

        <div className="mt-6 grid gap-4 lg:mt-0 lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[18.75rem_minmax(0,1fr)] xl:gap-6 2xl:grid-cols-[19.25rem_minmax(0,1fr)]">
          <aside className="hidden flex-shrink-0 lg:block">
            {/* Lista de filtre e mai inalta decat ecranul, deci panoul lipit
                primeste propriul scroll: altfel brandurile de la baza raman de
                neatins pana derulezi toata grila. Fara overscroll-contain: sus
                pe pagina panoul iese sub fold, iar cand scroll-ul lui se
                termina rotita trebuie sa mearga mai departe la pagina, altfel
                ramai blocat cu baza filtrelor sub ecran. top-32 = sub navbar
                (~123px). */}
            <Reveal className="lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:[-ms-overflow-style:none] lg:[scrollbar-width:thin]">
              <FilterSidebar
                filters={filters}
                onFiltersChange={updateFilters}
                availableBrands={data.brands}
                showAttributeFilters={showDetailedAttributeFilters}
                availableAttributes={availableAttributes}
                minPrice={data.minPrice}
                maxPrice={data.maxPrice}
              />
            </Reveal>
          </aside>

          <Reveal delay={0.08} className="min-w-0">
            <main className="min-w-0">
            <div
              ref={resultsTopRef}
              className="mb-4 border-b border-cinstit-brown/8 pb-3 scroll-mt-24"
            >
              <SortControls
                sortBy={sortBy}
                onSortChange={handleSortChange}
                filters={normalizedFilters}
                onRemoveFilter={handleRemoveFilter}
                subcategoryLabels={data.category.subcategories}
                attributes={availableAttributes}
                defaultMinPrice={data.minPrice}
                defaultMaxPrice={data.maxPrice}
                leading={
                  <button
                    onClick={() => setMobileFiltersOpen(true)}
                    aria-haspopup="dialog"
                    className="inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full bg-cinstit-brown px-4 text-[0.95rem] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 lg:hidden"
                  >
                    <Filter className="h-4 w-4" />
                    <span>Filtre</span>
                  </button>
                }
                trailing={
                  <span className="ml-auto shrink-0 whitespace-nowrap text-[0.85rem] font-semibold text-cinstit-browndeschis sm:text-base">
                    {totalResultCount} {totalResultCount === 1 ? "produs" : "produse"}
                    {/* „gasite" doar de la sm in sus: pe 390px randul de
                        controale nu are loc pentru el si numarul se taia. */}
                    <span className="hidden sm:inline">
                      {" "}
                      {totalResultCount === 1 ? "găsit" : "găsite"}
                    </span>
                  </span>
                }
              />

              {mobileFiltersOpen && (
                <AccessibleDialog
                  title="Filtre"
                  variant="sheet"
                  closeLabel="Închide filtrele"
                  onClose={() => setMobileFiltersOpen(false)}
                  panelClassName="border-cinstit-brown/12 bg-cinstit-secondary lg:hidden"
                  headerClassName="bg-cinstit-secondary/96 px-4 py-3"
                  titleClassName="text-lg font-semibold"
                >
                  <FilterSidebar
                    className="px-4 pb-2"
                    filters={filters}
                    onFiltersChange={updateFilters}
                    availableBrands={data.brands}
                    showAttributeFilters={showDetailedAttributeFilters}
                    availableAttributes={availableAttributes}
                    minPrice={data.minPrice}
                    maxPrice={data.maxPrice}
                  />
                  <div className="sticky bottom-0 border-t border-cinstit-brown/10 bg-cinstit-secondary/96 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(false)}
                      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35"
                    >
                      {navigationQueued || isNavigationPending ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : null}
                      Arată {totalResultCount} {totalResultCount === 1 ? "produs" : "produse"}
                    </button>
                  </div>
                </AccessibleDialog>
              )}
            </div>

            {totalResultCount > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
                  {paginatedProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      priority={shouldPrioritizeCategoryProductCard(index)}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8 space-y-4">
                    <p className="text-center text-sm font-semibold text-cinstit-browndeschis/80 sm:text-base">
                      Produse <span className="text-cinstit-brown">{visibleRangeStart}-{visibleRangeEnd}</span> din{" "}
                      <span className="text-cinstit-brown">{totalResultCount}</span>
                    </p>

                    {/* Mobil: compact, un singur rand (prev + X/Y + next) */}
                    <div className="flex items-center justify-center gap-3 sm:hidden">
                      {pageControl(
                        Math.max(1, safeCurrentPage - 1),
                        { disabled: safeCurrentPage === 1, ariaLabel: "Pagina anterioara", className: "inline-flex min-h-[2.5rem] items-center gap-1 rounded-full border border-cinstit-brown/10 bg-white px-4 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary disabled:cursor-not-allowed disabled:opacity-50" },
                        <>
                        <ChevronLeft className="h-4 w-4" />
                        Anterior
                        </>,
                      )}
                      <span className="whitespace-nowrap text-sm font-semibold text-cinstit-brown">
                        {safeCurrentPage} / {totalPages}
                      </span>
                      {pageControl(
                        Math.min(totalPages, safeCurrentPage + 1),
                        { disabled: safeCurrentPage === totalPages, ariaLabel: "Pagina urmatoare", className: "inline-flex min-h-[2.5rem] items-center gap-1 rounded-full border border-cinstit-brown/10 bg-white px-4 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary disabled:cursor-not-allowed disabled:opacity-50" },
                        <>
                        Urmator
                        <ChevronRight className="h-4 w-4" />
                        </>,
                      )}
                    </div>

                    {/* Desktop: numere complete */}
                    <div className="hidden flex-wrap items-center justify-center gap-2 sm:flex sm:gap-3">
                    {pageControl(
                      Math.max(1, safeCurrentPage - 1),
                      { disabled: safeCurrentPage === 1, className: "inline-flex min-h-[3rem] items-center gap-2 rounded-full border border-cinstit-brown/10 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition hover:border-cinstit-brown/30 hover:bg-cinstit-secondary disabled:cursor-not-allowed disabled:opacity-50 sm:text-base" },
                      <>
                      <ChevronLeft className="h-4 w-4" />
                      <span>Anterior</span>
                      </>,
                    )}

                    {pageNumbers.map((pageNumber, index) =>
                      pageNumber === "..." ? (
                        <span
                          key={`ellipsis-${index}`}
                          className="inline-flex min-h-[3rem] min-w-[3rem] items-center justify-center rounded-full px-3 py-2 text-sm font-semibold text-cinstit-browndeschis/70 sm:text-base"
                        >
                          ...
                        </span>
                      ) : (
                        pageControl(
                          pageNumber,
                          { current: safeCurrentPage === pageNumber, className: `inline-flex min-h-[3rem] min-w-[3rem] items-center justify-center rounded-full px-3 py-2 text-sm font-semibold transition sm:text-base ${
                            safeCurrentPage === pageNumber
                              ? "bg-cinstit-brown text-cinstit-secondary"
                              : "border border-cinstit-brown/10 bg-white text-cinstit-brown hover:border-cinstit-brown/30 hover:bg-cinstit-secondary"
                          }` },
                          pageNumber,
                        )
                      ),
                    )}

                    {pageControl(
                      Math.min(totalPages, safeCurrentPage + 1),
                      { disabled: safeCurrentPage === totalPages, className: "inline-flex min-h-[3rem] items-center gap-2 rounded-full border border-cinstit-brown/10 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition hover:border-cinstit-brown/30 hover:bg-cinstit-secondary disabled:cursor-not-allowed disabled:opacity-50 sm:text-base" },
                      <>
                      <span>Urmator</span>
                      <ChevronRight className="h-4 w-4" />
                      </>,
                    )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-6 py-16 text-center">
                <p className="text-2xl font-bold text-cinstit-brown mb-4">
                  {emptyTitle}
                </p>
                <button
                  onClick={() =>
                    updateFilters({
                      priceRange: { min: data.minPrice, max: data.maxPrice },
                      brands: [],
                      subcategories: [],
                      onlyNew: false,
                      onlyTop: false,
                      onlyDiscounted: false,
                      attributeValues: {},
                      attributeRanges: {},
                    })
                  }
                  className="inline-flex min-h-[3.25rem] items-center rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35"
                >
                  Reseteaza filtrele
                </button>
              </div>
            )}
            </main>
          </Reveal>
        </div>
      </div>
      </div>
    </MotionProvider>
  );
}
