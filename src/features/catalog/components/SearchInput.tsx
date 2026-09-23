"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  formatSearchPrice,
  useProductSearch,
} from "@/features/catalog/hooks/useProductSearch";
import { useNavbar } from "@/features/storefront/context/NavbarContext";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";

type OverlayPosition = {
  top: number;
  left: number;
  width: number;
};

const SearchInput = () => {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showAllMobileProducts, setShowAllMobileProducts] = useState(false);
  const {
    searchQuery,
    setSearchQuery,
    searchOpen,
    openSearchMobile,
    closeSearchMobile,
  } = useNavbar();
  const [position, setPosition] = useState<OverlayPosition>({
    top: 96,
    left: 0,
    width: 0,
  });
  const {
    inputRef,
    query,
    setQuery,
    trimmedQuery,
    loading,
    groups,
    activeGroup,
    setActiveGroup,
    filteredItems,
    clearSearch,
  } = useProductSearch({
    isOpen: focused || searchOpen,
    query: searchQuery,
    onQueryChange: setSearchQuery,
  });
  const shouldShowLayer = focused || searchOpen;

  const mobileVisibleItems = useMemo(
    () => (showAllMobileProducts ? filteredItems : filteredItems.slice(0, 6)),
    [filteredItems, showAllMobileProducts],
  );

  const updatePosition = useCallback(() => {
    const navElement = containerRef.current?.closest("nav");
    const siteContainer = navElement?.querySelector(".site-container");
    if (!navElement || !siteContainer) return;

    const navRect = navElement.getBoundingClientRect();
    const containerRect = siteContainer.getBoundingClientRect();
    setPosition({
      top: navRect.bottom,
      left: window.innerWidth < 1024 ? 0 : containerRect.left,
      width: window.innerWidth < 1024 ? window.innerWidth : containerRect.width,
    });
  }, []);

  useEffect(() => {
    if (!shouldShowLayer) return;

    const frameId = window.requestAnimationFrame(updatePosition);
    const handleResize = () => updatePosition();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
    };
  }, [shouldShowLayer, updatePosition]);

  useEffect(() => {
    if (!focused) return;

    const handleBreakpointResize = () => {
      if (window.innerWidth < 1024) {
        setFocused(false);
        openSearchMobile();
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFocused(false);
        inputRef.current?.blur();
      }
    };

    window.addEventListener("resize", handleBreakpointResize);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleBreakpointResize);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [focused, inputRef, openSearchMobile]);

  useEffect(() => {
    if (!searchOpen) return;

    const handleBreakpointResize = () => {
      if (window.innerWidth >= 1024) {
        closeSearchMobile();
        setFocused(true);
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }
    };

    window.addEventListener("resize", handleBreakpointResize);
    return () => window.removeEventListener("resize", handleBreakpointResize);
  }, [closeSearchMobile, inputRef, searchOpen]);

  const closeOverlay = useCallback(() => {
    setFocused(false);
    closeSearchMobile();
    inputRef.current?.blur();
  }, [closeSearchMobile, inputRef]);

  const submitSearch = useCallback(() => {
    if (trimmedQuery.length < 2) return;

    closeOverlay();
    setShowAllMobileProducts(false);
    router.push(`/cauta?q=${encodeURIComponent(trimmedQuery)}`);
  }, [closeOverlay, router, trimmedQuery]);

  useEffect(() => {
    if (!shouldShowLayer) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      if (containerRef.current?.contains(target)) return;
      if (target.closest?.("[data-search-layer]")) return;
      closeOverlay();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [closeOverlay, shouldShowLayer]);

  const responsiveLayer =
    typeof document !== "undefined" && shouldShowLayer
      ? createPortal(
          <>
            <div
              className="fixed inset-x-0 bottom-0 z-[54] bg-[rgba(19,8,1,0.58)] backdrop-blur-[2px]"
              style={{
                top: `${position.top}px`,
              }}
              onClick={closeOverlay}
            />

            <div
              ref={layerRef}
              className="fixed inset-x-0 z-[56] lg:inset-x-auto"
              style={{
                top: `${position.top}px`,
                left: searchOpen ? undefined : `${position.left}px`,
                width: searchOpen ? undefined : `${position.width}px`,
                height: searchOpen ? `calc(100dvh - ${position.top}px)` : undefined,
              }}
            >
              <div data-search-layer className="overflow-hidden border-t border-white/8 bg-[#f4efdf] shadow-[0_28px_70px_-24px_rgba(19,8,1,0.58)] lg:rounded-b-[1.35rem] lg:border-x lg:border-b lg:border-t-0">
                <div className="grid min-h-[26rem] lg:grid-cols-[15rem_minmax(0,1fr)]">
                  <aside
                    className={`max-h-[calc(100dvh-8.5rem)] overflow-y-auto overscroll-contain border-[#d8cfbc] bg-[#ebe4d2] p-3 ${
                      searchOpen ? "hidden" : "border-r"
                    } lg:block`}
                  >
                    <div className="mb-2 text-sm font-semibold text-cinstit-browndeschis/72">
                      Categorii
                    </div>
                    <div className="space-y-1.5">
                      {loading
                        ? Array.from({ length: 7 }).map((_, index) => (
                            <div
                              key={index}
                              className="h-13 animate-pulse rounded-[1rem] bg-white/60"
                            />
                          ))
                        : groups.map((group) => {
                            const isActive = activeGroup === group.key;
                            return (
                              <button
                                key={group.key}
                                type="button"
                                onClick={() => setActiveGroup(group.key)}
                                className={`flex w-full items-center justify-between rounded-[1rem] px-3 py-3 text-left transition ${
                                  isActive
                                    ? "bg-white text-cinstit-brown shadow-[0_16px_28px_-24px_rgba(78,31,0,0.42)]"
                                    : "bg-white/42 text-cinstit-browndeschis hover:bg-white/68"
                                }`}
                              >
                                <span className="pr-3 text-[15px] font-bold leading-tight">
                                  {group.label}
                                </span>
                                <span className="shrink-0 text-xl font-black text-cinstit-brown">
                                  {group.count}
                                </span>
                              </button>
                            );
                          })}
                    </div>
                  </aside>

                  <section className="flex max-h-[calc(100dvh-8.5rem)] min-w-0 flex-col bg-[#f4efdf]">
                    {searchOpen ? (
                      <button
                        type="button"
                        onClick={() => setShowMobileFilters((prev) => !prev)}
                        className="flex w-full shrink-0 items-center justify-center gap-3 border-b border-[#d8cfbc] bg-[#ebe4d2] px-4 py-4 text-center text-base font-bold text-cinstit-brown lg:hidden"
                      >
                        <SlidersHorizontal className="h-5 w-5" />
                        <span>
                          {showMobileFilters
                            ? "Ascunde filtrul"
                            : "Filtrează după categorie"}
                        </span>
                      </button>
                    ) : null}

                    {searchOpen && showMobileFilters ? (
                      <div className="space-y-1.5 bg-[#ebe4d2] p-3 lg:hidden">
                        {groups.map((group) => {
                          const isActive = activeGroup === group.key;
                          return (
                            <button
                              key={group.key}
                              type="button"
                              onClick={() => {
                                setActiveGroup(group.key);
                                setShowAllMobileProducts(false);
                                setShowMobileFilters(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-[1rem] px-4 py-4 text-left transition ${
                                isActive
                                  ? "bg-white text-cinstit-brown shadow-[0_16px_28px_-24px_rgba(78,31,0,0.42)]"
                                  : "bg-white/42 text-cinstit-browndeschis hover:bg-white/68"
                              }`}
                            >
                              <span className="pr-6 text-[0.98rem] font-bold leading-tight">
                                {group.label}
                              </span>
                              <span className="shrink-0 text-xl font-black text-cinstit-brown">
                                {group.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    <div className="shrink-0 border-b border-[#d8cfbc] px-5 py-3">
                      {trimmedQuery.length >= 2 ? (
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <h2 className="text-2xl font-bold leading-tight text-cinstit-brown">
                              Rezultate pentru „{trimmedQuery}&rdquo;
                            </h2>
                          </div>
                          <div className="text-right text-sm font-semibold text-cinstit-browndeschis/75">
                            {loading
                              ? "Se caută produse..."
                              : `${filteredItems.length} produse afisate`}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm font-semibold text-cinstit-browndeschis/75">
                          Scrie numele produsului dorit
                        </div>
                      )}
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
                      <div className="space-y-2.5 pr-1">
                        {loading ? (
                          Array.from({ length: 6 }).map((_, index) => (
                            <div
                              key={index}
                              className="h-24 animate-pulse rounded-[1rem] bg-white/60"
                            />
                          ))
                        ) : filteredItems.length > 0 ? (
                          (searchOpen ? mobileVisibleItems : filteredItems).map((item) => {
                            const searchImage = getCatalogImageProps(item.image, "searchThumb");

                            return (
                              <Link
                                key={item.id}
                                href={`/product/${item.slug}`}
                                onClick={closeOverlay}
                                className={`flex items-center gap-3 rounded-[1rem] border border-[#d8cfbc] bg-[#f8f4e8] px-3 py-3 transition hover:bg-white sm:gap-4 sm:px-4 lg:gap-4 lg:px-4 ${
                                  item.inStock ? "" : "opacity-55 grayscale"
                                }`}
                              >
                                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[0.85rem] bg-white sm:h-16 sm:w-16">
                                  <Image
                                    src={searchImage.src}
                                    alt={item.title}
                                    fill
                                    className="object-contain p-2"
                                    sizes="(max-width: 640px) 56px, 64px"
                                    unoptimized={searchImage.unoptimized}
                                  />
                                </div>

                              <div className="min-w-0 flex-1">
                                <div className="mb-1 flex items-center gap-2">
                                  {item.isNew ? (
                                    <span className="rounded-full bg-cinstit-main px-2 py-1 text-xs font-semibold text-cinstit-brown">
                                      Nou
                                    </span>
                                  ) : null}
                                  <span className="line-clamp-1 text-xs font-semibold text-cinstit-browndeschis/70">
                                    {[item.brand, item.category, item.subcategory]
                                      .filter(Boolean)
                                      .join(" • ")}
                                  </span>
                                </div>
                                <h3 className="line-clamp-2 text-[0.98rem] font-black leading-tight text-cinstit-brown sm:text-[1.05rem]">
                                  {item.title}
                                </h3>
                              </div>

                              <div className="shrink-0 pl-2 text-right sm:pl-3">
                                {item.isDiscounted && item.oldPrice ? (
                                  <div className="text-xs font-semibold text-cinstit-browndeschis/45 line-through">
                                    {formatSearchPrice(item.oldPrice)} lei
                                  </div>
                                ) : null}
                                <div
                                  className={`text-[1.3rem] font-black leading-none sm:text-[2rem] ${
                                    item.isDiscounted && item.oldPrice
                                      ? "text-cinstit-red"
                                      : "text-cinstit-brown"
                                  }`}
                                >
                                  {formatSearchPrice(item.price)} lei
                                </div>
                                {item.inStock ? null : (
                                  <div className="mt-1 text-xs font-semibold text-cinstit-browndeschis/70">
                                    Stoc epuizat
                                  </div>
                                )}
                              </div>
                              </Link>
                            );
                          })
                        ) : trimmedQuery.length >= 2 ? (
                          <div className="rounded-[1rem] bg-white/72 px-6 py-10 text-center text-base font-semibold text-cinstit-browndeschis/78">
                            Nu exista rezultate pentru &quot;{trimmedQuery}&quot;.
                          </div>
                        ) : (
                          <div className="rounded-[1rem] bg-white/72 px-6 py-10 text-center text-base font-semibold text-cinstit-browndeschis/78">
                            Începe să scrii pentru a vedea sugestii rapide și produse relevante.
                          </div>
                        )}
                      </div>
                    </div>
                    {searchOpen && filteredItems.length > 6 && !showAllMobileProducts ? (
                      <div className="border-t border-[#d8cfbc] px-5 py-6 text-center lg:hidden">
                        <button
                          type="button"
                          onClick={() => setShowAllMobileProducts(true)}
                          className="inline-flex items-center gap-3 text-[1rem] font-bold text-cinstit-brown"
                        >
                          <span>Vezi tot</span>
                          <span className="text-xl leading-none">⌄</span>
                        </button>
                      </div>
                    ) : null}
                  </section>
                </div>
              </div>
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <>
      <div ref={containerRef} className="relative w-full min-w-0 flex-1 lg:max-w-none 2xl:max-w-[54rem]">
        <div
          className={`flex h-12 w-full items-center rounded-full px-4 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] transition sm:px-5 sm:py-3 ${
            focused || searchOpen
              ? "bg-white ring-2 ring-cinstit-main/55"
              : "bg-white hover:bg-cinstit-secondary/60"
          }`}
        >
          <Search className="mr-2 h-5 w-5 text-cinstit-brown opacity-70" />
          <input
            ref={inputRef}
            type="text"
            name="q"
            value={query}
            autoComplete="off"
            placeholder="Caută produsul dorit"
            className="w-full bg-transparent text-base text-cinstit-brown outline-none placeholder:text-sm placeholder:text-cinstit-brown/45 sm:placeholder:text-base"
            onFocus={() => {
              if (window.innerWidth < 1024) {
                openSearchMobile();
              } else {
                setFocused(true);
              }
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setShowAllMobileProducts(false);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              submitSearch();
            }}
          />
          {query || searchOpen ? (
            <button
              type="button"
              onClick={() => {
                if (query) {
                  clearSearch();
                  setShowAllMobileProducts(false);
                  return;
                }
                closeOverlay();
              }}
              className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-full text-cinstit-browndeschis/55 hover:bg-cinstit-secondary hover:text-cinstit-brown"
              aria-label={query ? "Sterge cautarea" : "Inchide cautarea"}
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
      {responsiveLayer}
    </>
  );
};

export default SearchInput;
