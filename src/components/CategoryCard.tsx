"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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

const CategoryCard = ({ category }: { category: Category }) => {
  const imageRaw = category.image?.trim();
  const iconRaw = category.icon?.trim();

  const imageSrc = useMemo(() => {
    if (!imageRaw) return null;
    if (!looksLikeImageSource(imageRaw)) return null;
    return resolveImageSrc(imageRaw);
  }, [imageRaw]);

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
    if (imageSrc) return "image";
    if (iconImageSrc) return "icon-image";
    if (iconText) return "icon-text";
    return "logo";
  });

  const onImageError = () => {
    if (mode === "image") {
      if (iconImageSrc) setMode("icon-image");
      else if (iconText) setMode("icon-text");
      else setMode("logo");
      return;
    }
    if (mode === "icon-image") {
      setMode("logo");
    }
  };

  return (
    <Link href={`/category/${category.slug}`}>
      <div className="bg-cinstit-secondary rounded-[2.2rem] p-5 xs:p-6 sm:p-7 flex flex-col items-center justify-center w-full h-[240px] xs:h-[240px] sm:h-[240px] shadow-lg cursor-pointer border-2 border-cinstit-browndeschis">
        <div className="relative w-24 h-24 sm:w-32 sm:h-32 mb-5 sm:mb-7">
          {mode === "icon-text" ? (
            <span className="w-full h-full flex items-center justify-center text-5xl sm:text-6xl leading-none">
              {iconText}
            </span>
          ) : (
            <img
              src={
                mode === "image"
                  ? (imageSrc ?? FALLBACK_IMAGE)
                  : mode === "icon-image"
                    ? (iconImageSrc ?? FALLBACK_IMAGE)
                    : FALLBACK_IMAGE
              }
              alt={category.name}
              className="w-full h-full object-contain"
              onError={onImageError}
            />
          )}
        </div>
        <p className="text-3xl font-bold text-cinstit-brown text-center leading-tight">
          {category.name}
        </p>
      </div>
    </Link>
  );
};

export default CategoryCard;
