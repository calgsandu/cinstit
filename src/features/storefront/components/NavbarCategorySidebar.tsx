"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronRight, X, ChevronLeft, Store } from "lucide-react";
import { createPortal } from "react-dom";
import { useNavbar } from "@/features/store/context/NavbarContext";
import type { Category } from "@/features/admin-categories/types";

const FALLBACK_IMAGE = "/logoresized.png";

const normalizeDbImageValue = (value: string) => {
  let raw = value.trim().replaceAll("&amp;", "&");

  for (let index = 0; index < 2; index += 1) {
    const startsLikeJson =
      raw.startsWith('"') || raw.startsWith("{") || raw.startsWith("[");
    if (!startsLikeJson) break;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (typeof parsed === "string") {
        raw = parsed;
        continue;
      }
      if (Array.isArray(parsed) && typeof parsed[0] === "string") {
        raw = parsed[0];
        continue;
      }
      if (parsed && typeof parsed === "object") {
        const candidate =
          (parsed as { url?: unknown }).url ??
          (parsed as { secure_url?: unknown }).secure_url ??
          (parsed as { src?: unknown }).src;
        if (typeof candidate === "string") {
          raw = candidate;
          continue;
        }
      }
    } catch {
      break;
    }
    break;
  }

  return raw
    .replace(/^["']|["']$/g, "")
    .replaceAll("\\/", "/")
    .replaceAll("\\\\", "\\")
    .trim();
};

const looksLikeImageSource = (value: string) =>
  value.startsWith("/") ||
  value.startsWith("http://") ||
  value.startsWith("https://") ||
  value.startsWith("./") ||
  value.startsWith("../") ||
  value.startsWith("data:image/") ||
  value.includes("/") ||
  /\.(png|jpe?g|webp|svg|gif|avif)$/i.test(value);

const resolveImageSrc = (value: string) => {
  const raw = normalizeDbImageValue(value);
  if (!raw) return null;
  if (raw.startsWith("data:image/")) return raw;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return raw;
  if (raw.startsWith("./")) return `/${raw.slice(2)}`;
  if (raw.startsWith("../")) return null;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(raw)) {
    return `https://${raw}`;
  }
  if (/\.(png|jpe?g|webp|svg|gif|avif)$/i.test(raw)) {
    return `/${raw}`;
  }
  return null;
};

type DisplayMode = "image" | "icon-image" | "icon-text" | "logo";

function CategorySidebarIcon({
  icon,
  alt,
}: {
  icon?: string;
  alt: string;
}) {
  const iconRaw = icon?.trim();

  const iconImageSrc = useMemo(() => {
    if (!iconRaw) return null;
    if (!looksLikeImageSource(iconRaw)) return null;
    return resolveImageSrc(iconRaw);
  }, [iconRaw]);

  const iconText = useMemo(() => {
    if (!iconRaw) return null;
    if (iconImageSrc) return null;
    return normalizeDbImageValue(iconRaw);
  }, [iconRaw, iconImageSrc]);

  const [mode, setMode] = useState<DisplayMode>(() => {
    if (iconImageSrc) return "icon-image";
    if (iconText) return "icon-text";
    return "logo";
  });

  const onImageError = () => {
    if (mode === "icon-image") {
      setMode("logo");
    }
  };

  if (mode === "icon-text") {
    return (
      <span className="w-6 h-6 flex items-center justify-center text-lg leading-none">
        {iconText}
      </span>
    );
  }

  return (
    <img
      src={
        mode === "icon-image" ? (iconImageSrc ?? FALLBACK_IMAGE) : FALLBACK_IMAGE
      }
      alt={alt}
      width={24}
      height={24}
      className="object-contain"
      onError={onImageError}
    />
  );
}

export default function NavbarCategorySidebar({
  categories,
}: {
  categories: Category[];
}) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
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
                  className="rounded-full bg-cinstit-brown/10 p-1 transition"
                >
                  <X className="h-6 w-6 text-cinstit-brown" />
                </button>
              </div>

              <div className="relative flex-1 overflow-y-auto p-4">
                <div
                  className={`absolute inset-0 w-full p-4 transition-transform duration-300 ${
                    activeCategory
                      ? "pointer-events-none -translate-x-full opacity-0"
                      : "translate-x-0 opacity-100"
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    {categoriesWithSubs.map((cat) => (
                      <div
                        key={cat.id}
                        onClick={() =>
                          cat.subcategories.length > 0
                            ? handleCategoryClick(cat.slug)
                            : closeSidebar()
                        }
                        className="group flex cursor-pointer items-center justify-between rounded-xl border-transparent p-3 transition hover:border-cinstit-brown/10 hover:bg-cinstit-main/50"
                      >
                        <div className="flex items-center gap-3 font-semibold text-cinstit-brown transition-transform group-hover:translate-x-1">
                          <CategorySidebarIcon icon={cat.icon} alt={cat.name} />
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
                  className={`absolute inset-0 w-full p-4 transition-transform duration-300 ${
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
                    Inapoi
                  </button>

                  <div className="flex flex-col gap-2">
                    <Link
                      href={`/category/${activeCategory}`}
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

                    {activeSubcategories.map((sub) => (
                      <Link
                        key={sub.id}
                        href={`/category/${activeCategory}?sub=${sub.slug}`}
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
      <button
        onClick={toggleSidebar}
        className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-3 py-2 text-sm font-semibold text-cinstit-brown shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] sm:px-6 sm:py-3 sm:text-base"
      >
        <Store className="h-4 w-4 sm:h-6 sm:w-6" />
        <span>Categorii</span>
      </button>
      {sidebarLayer}
    </>
  );
}
