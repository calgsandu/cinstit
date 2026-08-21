"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { NavCategory } from "@/features/catalog/types";
import { CategoryIconGlyph } from "@/lib/icons/category-icons";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";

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
}: {
  category: NavCategory;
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

  const displayImage = getCloudinaryImageProps(
    mode === "image" ? (imageSrc ?? FALLBACK_IMAGE) : FALLBACK_IMAGE,
    "categoryCard",
  );
  const isInlineImage = displayImage.src.startsWith("data:image/");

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
      <div className="flex h-full w-full flex-col rounded-[1rem] bg-white p-2 shadow-[0_20px_42px_-34px_rgba(78,31,0,0.28)] transition-shadow duration-300 group-hover:shadow-[0_24px_46px_-32px_rgba(78,31,0,0.32)] sm:rounded-[1.35rem] sm:p-4">
        <div className="aspect-square w-full rounded-[0.85rem] bg-white p-1 transition-colors duration-300 group-hover:bg-white sm:rounded-[1.15rem] sm:p-3">
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[0.85rem] sm:rounded-[1rem]">
            {mode === "icon" ? (
              <div className="flex h-[76%] w-[76%] items-center justify-center rounded-[1rem] bg-white/45 text-cinstit-brown shadow-[0_14px_24px_-24px_rgba(78,31,0,0.28)] sm:rounded-[1.25rem]">
                <CategoryIconGlyph
                  icon={category.icon}
                  className="h-16 w-16 sm:h-24 sm:w-24 md:h-32 md:w-32"
                />
              </div>
            ) : (
              <Image
                src={displayImage.src}
                alt={category.name}
                fill
                sizes="(max-width: 640px) 31vw, (max-width: 1280px) 23vw, 16vw"
                className="object-contain p-[9%] transition-transform duration-500 group-hover:scale-[1.03]"
                onError={onImageError}
                unoptimized={displayImage.unoptimized || isInlineImage}
              />
            )}
          </div>
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.6em] text-left text-[0.74rem] font-semibold leading-tight text-cinstit-brown sm:mt-3 sm:text-[1rem]">
          {category.name}
        </p>
      </div>
    </Link>
  );
};

export default CategoryCard;
