"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Category } from "@/features/catalog/types";
import { CategoryIconGlyph } from "@/lib/icons/category-icons";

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

type DisplayMode = "image" | "icon" | "logo";

const CategoryCard = ({
  category,
  animationIndex = 0,
}: {
  category: Category;
  animationIndex?: number;
}) => {
  const imageRaw = category.image?.trim();

  const imageSrc = useMemo(() => {
    if (!imageRaw) return null;
    if (!looksLikeImageSource(imageRaw)) return null;
    return resolveImageSrc(imageRaw);
  }, [imageRaw]);

  const [mode, setMode] = useState<DisplayMode>(() => {
    if (imageSrc) return "image";
    if (category.icon?.trim()) return "icon";
    return "logo";
  });
  void animationIndex;

  const onImageError = () => {
    if (mode === "image") {
      if (category.icon?.trim()) setMode("icon");
      else setMode("logo");
      return;
    }
    setMode("logo");
  };

  return (
    <Link href={`/categorie/${category.slug}`} className="group block h-full">
      <div className="flex h-full min-h-[392px] w-full flex-col rounded-[1.5rem] bg-white p-6 shadow-[0_20px_42px_-34px_rgba(78,31,0,0.28)] transition-shadow duration-300 group-hover:shadow-[0_24px_46px_-32px_rgba(78,31,0,0.32)]">
        <div className="aspect-square w-full rounded-[1.25rem] bg-[#ebe5d4] p-4 transition-colors duration-300 group-hover:bg-[#e7dfcb] sm:p-5">
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[1rem]">
            {mode === "icon" ? (
              <div className="flex h-[76%] w-[76%] items-center justify-center rounded-[1.25rem] bg-white/45 text-cinstit-brown shadow-[0_14px_24px_-24px_rgba(78,31,0,0.28)]">
                <CategoryIconGlyph
                  icon={category.icon}
                  className="h-28 w-28 sm:h-32 sm:w-32"
                />
              </div>
            ) : (
              <img
                src={
                  mode === "image"
                    ? (imageSrc ?? FALLBACK_IMAGE)
                    : FALLBACK_IMAGE
                }
                alt={category.name}
                className="h-[82%] w-[82%] object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                onError={onImageError}
              />
            )}
          </div>
        </div>

        <div className="mt-5 flex min-h-[124px] flex-col">
          <p className="line-clamp-2 text-left text-[1.6rem] font-semibold leading-tight text-cinstit-brown">
            {category.name}
          </p>
          {category.metaDescription?.trim() ? (
            <p className="mt-4 line-clamp-2 min-h-12 text-left text-sm leading-6 text-cinstit-browndeschis/78">
              {category.metaDescription.trim()}
            </p>
          ) : (
            <div className="mt-4 min-h-12" aria-hidden="true" />
          )}
        </div>
      </div>
    </Link>
  );
};

export default CategoryCard;
