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
    <Link href={`/category/${category.slug}`} className="group block h-full">
      <div className="flex h-full min-h-[240px] w-full flex-col justify-between rounded-[1.5rem] bg-white p-6 shadow-[0_24px_50px_-34px_rgba(78,31,0,0.45)] transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_30px_58px_-28px_rgba(78,31,0,0.48)]">
        <div className="flex flex-1 items-center justify-center rounded-[1.25rem] bg-cinstit-secondary p-6 transition-colors duration-300 group-hover:bg-cinstit-main/10">
          <div className="relative h-28 w-28 sm:h-32 sm:w-32">
            {mode === "icon-text" ? (
              <span className="flex h-full w-full items-center justify-center text-5xl leading-none sm:text-6xl">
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
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                onError={onImageError}
              />
            )}
          </div>
        </div>

        <div className="mt-6 flex items-end justify-between gap-4">
          <p className="text-left text-2xl font-semibold leading-tight text-cinstit-brown">
            {category.name}
          </p>
          <span className="rounded-full bg-cinstit-main/18 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-cinstit-brown transition-all duration-300 group-hover:-translate-y-0.5 group-hover:bg-cinstit-main/28 group-hover:shadow-[0_12px_24px_-18px_rgba(78,31,0,0.38)]">
            Vezi
          </span>
        </div>
        <p className="mt-3 text-left text-sm leading-6 text-cinstit-browndeschis/80">
          Selecții clare, cu imagini mari și acces rapid către produse.
        </p>
      </div>
    </Link>
  );
};

export default CategoryCard;
