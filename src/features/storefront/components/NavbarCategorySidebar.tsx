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
              className={`fixed left-0 top-0 z-[70] flex h-dvh w-[65%] transform flex-col bg-cinstit-secondary shadow-2xl transition-transform duration-300 md:w-[400px] ${
                isSidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between border-b border-cinstit-brown/10 bg-cinstit-secondary p-5">
                <h2 className="flex-1 text-center text-xl font-bold text-cinstit-brown">
                  {activeCategoryData ? activeCategoryData.name : "Categorii"}
                </h2>
                <button
                  onClick={closeSidebar}
                  type="button"
                  aria-label="Închide categoriile"
                  className="rounded-full bg-cinstit-brown/10 p-1 transition"
                >
                  <X className="h-6 w-6 text-cinstit-brown" />
                </button>
              </div>

              <div className="relative flex-1 overflow-y-auto overflow-x-hidden">
                <div
                  className={`absolute inset-0 box-border overflow-x-hidden p-4 transition-transform duration-300 ${
                    activeCategory
                      ? "pointer-events-none -translate-x-full opacity-0"
                      : "translate-x-0 opacity-100"
                  }`}
                >
                  <div className="flex flex-col gap-2">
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
                        className="group flex cursor-pointer items-center justify-between rounded-xl border-transparent p-3 transition hover:border-cinstit-brown/10 hover:bg-cinstit-main/50"
                      >
                        <div className="flex items-center gap-3 font-semibold text-cinstit-brown transition-transform group-hover:translate-x-1">
                          <CategoryIconGlyph
                            icon={cat.icon}
                            className="h-6 w-6"
                          />
                          <span>{cat.name}</span>
                        </div>
                        {cat.subcategories.length > 0 && (
                          <ChevronRight className="h-5 w-5 text-cinstit-brown/70" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={`absolute inset-0 box-border overflow-x-hidden p-4 transition-transform duration-300 ${
                    activeCategory
                      ? "translate-x-0 opacity-100"
                      : "pointer-events-none translate-x-full opacity-0"
                  }`}
                >
                  <button
                    onClick={backToCategories}
                    className="mb-6 flex items-center gap-2 font-bold text-cinstit-brown transition hover:opacity-70"
                  >
                    <ChevronLeft className="h-5 w-5" />
                    Înapoi
                  </button>

                  <div className="flex flex-col gap-2">
                    <Link
                      href={`/categorie/${activeCategory}`}
                      onClick={closeSidebar}
                      className="mb-2 rounded-xl bg-cinstit-main/30 p-3 text-center font-medium text-cinstit-brown transition hover:bg-cinstit-main/50"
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
                        className="rounded-lg p-3 text-cinstit-brown/80 transition hover:bg-cinstit-main/20 hover:text-cinstit-brown"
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
