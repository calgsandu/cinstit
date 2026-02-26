"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Rows3, ChevronRight, X, ChevronLeft } from "lucide-react";
import { useNavbar } from "@/context/NavbarContext";
import type { Category } from "@/components/admin/categories/types";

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

  return (
    <>
      <button
        onClick={toggleSidebar}
        className="flex items-center gap-2 bg-cinstit-secondary text-cinstit-brown sm:px-6 sm:py-3 px-4 py-2 rounded-full font-semibold shadow-sm text-base whitespace-nowrap"
      >
        <Rows3 className="w-4 h-4 sm:w-6 sm:h-6" />
        <span>Categorii</span>
      </button>

      <div
        className={`fixed inset-0 bg-black/50 z-60 transition-opacity duration-300 ${
          isSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeSidebar}
      />

      <div
        className={`fixed top-0 left-0 h-full w-[65%] md:w-[400px] bg-cinstit-secondary shadow-2xl z-70 transform transition-transform duration-300 flex flex-col ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-cinstit-brown/10 flex items-center justify-between bg-cinstit-secondary">
          <h2 className="flex-1 text-xl font-bold text-cinstit-brown text-center">
            {activeCategoryData ? activeCategoryData.name : "Categorii"}
          </h2>
          <button
            onClick={closeSidebar}
            className="p-1 bg-cinstit-brown/10 rounded-full transition"
          >
            <X className="w-6 h-6 text-cinstit-brown" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 relative">
          <div
            className={`absolute inset-0 p-4 transition-transform duration-300 w-full ${
              activeCategory
                ? "-translate-x-full opacity-0 pointer-events-none"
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
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-cinstit-main/50 cursor-pointer border-transparent hover:border-cinstit-brown/10 transition group"
                >
                  <div className="flex items-center gap-3 text-cinstit-brown font-semibold group-hover:translate-x-1 transition-transform">
                    <CategorySidebarIcon
                      icon={cat.icon}
                      alt={cat.name}
                    />
                    <span>{cat.name}</span>
                  </div>
                  {cat.subcategories.length > 0 && (
                    <ChevronRight className="w-5 h-5 text-cinstit-brown/70" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div
            className={`absolute inset-0 p-4 transition-transform duration-300 w-full ${
              activeCategory
                ? "translate-x-0 opacity-100"
                : "translate-x-full opacity-0 pointer-events-none"
            }`}
          >
            <button
              onClick={backToCategories}
              className="flex items-center gap-2 text-cinstit-brown font-bold mb-6 hover:opacity-70 transition"
            >
              <ChevronLeft className="w-5 h-5" />
              Inapoi
            </button>

            <div className="flex flex-col gap-2">
              <Link
                href={`/category/${activeCategory}`}
                onClick={closeSidebar}
                className="p-3 rounded-xl bg-cinstit-main/30 text-cinstit-brown font-medium hover:bg-cinstit-main/50 transition text-center mb-2"
              >
                Toate produsele
              </Link>

              <div className="h-px bg-cinstit-brown/10 my-2 w-full"></div>

              {activeSubcategories.length === 0 && (
                <p className="text-cinstit-brown/70 text-sm">
                  Nu exista inca subcategorii pentru aceasta categorie.
                </p>
              )}

              {activeSubcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/category/${activeCategory}?sub=${sub.slug}`}
                  onClick={closeSidebar}
                  className="p-3 rounded-lg text-cinstit-brown/80 hover:text-cinstit-brown hover:bg-cinstit-main/20 transition"
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
