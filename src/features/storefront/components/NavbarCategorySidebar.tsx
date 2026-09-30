"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, X, ChevronLeft, Store } from "lucide-react";
import { createPortal } from "react-dom";
import { useNavbar } from "@/features/storefront/context/NavbarContext";
import type { NavCategory, NavSubcategory } from "@/features/catalog";
import { CategoryIconGlyph } from "@/lib/icons/category-icons";
import SmartTooltip from "@/components/site/SmartTooltip";

export default function NavbarCategorySidebar({
  categories,
  compact = false,
}: {
  categories: NavCategory[];
  compact?: boolean;
}) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const router = useRouter();
  const {
    isSidebarOpen,
    activeCategory,
    toggleSidebar,
    closeSidebar,
    handleCategoryClick,
    backToCategories,
  } = useNavbar();

  const categoriesWithSubs = categories;

  const activeCategoryData = categoriesWithSubs.find(
    (cat) => cat.slug === activeCategory
  );

  const activeSubcategories = activeCategoryData?.subcategories ?? [];

  const sidebarLayer =
    mounted
      ? createPortal(
          <>
            <div
              className={`fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 ${
                isSidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
              onClick={closeSidebar}
            />

            <div
              className={`fixed left-0 top-0 z-[70] flex h-dvh w-[80%] max-w-80 transform flex-col bg-cinstit-secondary shadow-2xl transition-transform duration-300 md:w-[400px] ${
                isSidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between border-b border-cinstit-brown/10 bg-cinstit-secondary px-4 py-3 md:p-5">
                <h2 className="flex-1 text-center text-lg font-bold text-cinstit-brown md:text-xl">
                  {activeCategoryData ? activeCategoryData.name : "Categorii"}
                </h2>
                <button
                  onClick={closeSidebar}
                  type="button"
                  aria-label="Închide categoriile"
                  className="rounded-full bg-cinstit-brown/10 p-1 transition"
                >
                  <X className="h-5 w-5 text-cinstit-brown md:h-6 md:w-6" />
                </button>
              </div>

              <div className="relative flex-1 overflow-y-auto overflow-x-hidden">
                <div
                  className={`absolute inset-0 box-border overflow-x-hidden p-2 transition-transform duration-300 md:p-4 ${
                    activeCategory
                      ? "pointer-events-none -translate-x-full opacity-0"
                      : "translate-x-0 opacity-100"
                  }`}
                >
                  <div className="flex flex-col gap-0.5 md:gap-2">
                    {categoriesWithSubs.map((cat) => (
                      <div
                        key={cat.id}
                        onClick={() => {
                          if (cat.subcategories.length > 0) {
                            handleCategoryClick(cat.slug);
                          } else {
                            closeSidebar();
                            router.push(`/categorie/${cat.slug}`);
                          }
                        }}
                        className="group flex cursor-pointer items-center justify-between gap-2 rounded-xl border-transparent px-3 py-2.5 transition hover:border-cinstit-brown/10 hover:bg-cinstit-main/50 md:p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5 text-sm font-semibold leading-snug text-cinstit-brown transition-transform group-hover:translate-x-1 md:gap-3 md:text-base">
                          <CategoryIconGlyph
                            icon={cat.icon}
                            className="h-5 w-5 md:h-6 md:w-6"
                          />
                          <span>{cat.name}</span>
                        </div>
                        {cat.subcategories.length > 0 && (
                          <ChevronRight className="h-4 w-4 shrink-0 text-cinstit-brown/70 md:h-5 md:w-5" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={`absolute inset-0 box-border overflow-x-hidden p-2 transition-transform duration-300 md:p-4 ${
                    activeCategory
                      ? "translate-x-0 opacity-100"
                      : "pointer-events-none translate-x-full opacity-0"
                  }`}
                >
                  <button
                    onClick={backToCategories}
                    className="mb-3 flex items-center gap-1.5 px-1 text-sm font-bold text-cinstit-brown transition hover:opacity-70 md:mb-6 md:gap-2 md:px-0 md:text-base"
                  >
                    <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" />
                    Înapoi
                  </button>

                  <div className="flex flex-col gap-0.5 md:gap-2">
                    <Link
                      href={`/categorie/${activeCategory}`}
                      onClick={closeSidebar}
                      className="mb-1 rounded-xl bg-cinstit-main/30 p-2.5 text-center text-sm font-medium text-cinstit-brown transition hover:bg-cinstit-main/50 md:mb-2 md:p-3 md:text-base"
                    >
                      Toate produsele
                    </Link>

                    <div className="my-2 h-px w-full bg-cinstit-brown/10" />

                    {activeSubcategories.length === 0 && (
                      <p className="text-sm text-cinstit-brown/70">
                        Nu exista inca subcategorii pentru aceasta categorie.
                      </p>
                    )}

                    {activeSubcategories.map((sub: NavSubcategory) => (
                      <Link
                        key={sub.id}
                        href={`/categorie/${activeCategory}?sub=${sub.slug}`}
                        onClick={closeSidebar}
                        className="rounded-lg px-3 py-2.5 text-sm text-cinstit-brown/80 transition hover:bg-cinstit-main/20 hover:text-cinstit-brown md:p-3 md:text-base"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <>
      <div className="group relative inline-flex items-center justify-center">
        <button
          onClick={toggleSidebar}
          className={
            compact
              ? "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-cinstit-brown/10 bg-white/94 px-4 text-cinstit-brown shadow-[0_16px_30px_-24px_rgba(78,31,0,0.32)] transition hover:bg-cinstit-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 max-[560px]:w-12 max-[560px]:px-0"
              : "flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-3 py-2 text-sm font-semibold text-cinstit-brown shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] transition hover:bg-cinstit-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 sm:px-6 sm:py-3 sm:text-base"
          }
        >
          <Store className={compact ? "h-5 w-5" : "h-4 w-4 sm:h-6 sm:w-6"} />
          {compact ? (
            <>
              <span className="font-semibold max-[560px]:hidden">Categorii</span>
              <span className="sr-only">Categorii</span>
            </>
          ) : (
            <span>Categorii</span>
          )}
        </button>
        {compact ? (
          <SmartTooltip className="min-[561px]:hidden">Categorii</SmartTooltip>
        ) : null}
      </div>
      {sidebarLayer}
    </>
  );
}
