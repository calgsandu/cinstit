"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ProductView } from "@/components/product-types";
import ProductDetails from "@/components/ProductDetails";
import ProductSpecifications from "@/components/ProductSpecifications";

type Props = {
  product: ProductView;
};

const HEX_COLOR_NAME_MAP: Record<string, string> = {
  "#000000": "Negru",
  "#FFFFFF": "Alb",
  "#808080": "Gri",
  "#C0C0C0": "Argintiu",
  "#FF0000": "Roșu",
  "#800000": "Vișiniu",
  "#00FF00": "Verde",
  "#008000": "Verde închis",
  "#0000FF": "Albastru",
  "#000080": "Bleumarin",
  "#FFFF00": "Galben",
  "#FFA500": "Portocaliu",
  "#A52A2A": "Maro",
  "#800080": "Mov",
  "#FFC0CB": "Roz",
  "#D3D3D3": "Gri deschis",
};

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const getDisplayColorLabel = (label: string, hex: string) => {
  const trimmed = label.trim();
  if (trimmed && !HEX_PATTERN.test(trimmed)) return trimmed;
  return HEX_COLOR_NAME_MAP[hex.toUpperCase()] ?? "Culoare";
};

export default function ProductContent({ product }: Props) {
  const images = useMemo(() => {
    const list = product.images?.length ? product.images : [product.image];
    // filter out any empty strings just in case
    return list.filter(Boolean);
  }, [product.image, product.images]);

  const [selectedImage, setSelectedImage] = useState(0);
  const safeSelectedIndex =
    images.length > 0 ? Math.min(selectedImage, images.length - 1) : 0;
  const mainSrc = images[safeSelectedIndex] ?? product.image;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 items-start">
      {/* Left: main image */}
      <div>
        <div className="relative w-full bg-white/95 rounded-[32px] sm:rounded-[38px] flex items-center justify-center overflow-hidden min-h-[320px] sm:min-h-[420px] lg:min-h-[590px] xl:min-h-[620px] border border-cinstit-browndeschis/15 shadow-[0_10px_28px_rgba(78,31,0,0.08)] ring-1 ring-black/5">
          <Image
            src={mainSrc}
            alt={product.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-3 sm:p-5 md:p-6 lg:p-7"
            priority
          />
        </div>
      </div>

      {/* Right (row 1): title/desc + thumbnails + price/buttons */}
      <ProductDetails product={product}>
        {images.length > 0 && (
          <div className="mb-7 sm:mb-9">
            <div className="flex gap-2 sm:gap-3 justify-start flex-wrap">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  onClick={() => setSelectedImage(idx)}
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-xl overflow-hidden border transition-all duration-200 bg-white ${
                    safeSelectedIndex === idx
                      ? "border-2 border-cinstit-brown ring-2 ring-cinstit-highlight/60 shadow-md"
                      : "border-cinstit-browndeschis/20 hover:border-cinstit-browndeschis/50"
                  }`}
                  aria-label={`Select image ${idx + 1}`}
                  type="button"
                >
                  <Image
                    src={img}
                    alt={`${product.title} ${idx + 1}`}
                    fill
                    sizes="(max-width: 640px) 64px, (max-width: 768px) 80px, 96px"
                    className="object-contain p-1.5 sm:p-2 bg-white"
                  />
                </button>
              ))}
            </div>

            {product.colorOptions.length > 0 && (
              <div className="mt-4 sm:mt-5">
                <p className="text-sm sm:text-base font-semibold text-cinstit-browndeschis uppercase tracking-wide mb-2.5">
                  Culoare
                </p>
                <div className="flex flex-wrap items-center justify-start gap-2.5 sm:gap-3">
                  {product.colorOptions.map((option) => (
                    <Link
                      key={`${option.variantSlug}-${option.hex}`}
                      href={`/product/${option.variantSlug}`}
                      className={`inline-flex items-center gap-2.5 rounded-full border px-3 py-2 transition ${
                        option.isCurrent
                          ? "border-2 border-cinstit-brown bg-cinstit-highlight/60 ring-2 ring-cinstit-highlight/60 shadow-sm"
                          : "border-cinstit-browndeschis/30 bg-cinstit-secondary hover:border-cinstit-browndeschis"
                      }`}
                      aria-label={`Alege culoarea ${getDisplayColorLabel(option.label, option.hex)}`}
                      title={`${getDisplayColorLabel(option.label, option.hex)} (${option.hex})`}
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-cinstit-browndeschis/40"
                        style={{ backgroundColor: option.hex }}
                      />
                      <span className="text-sm sm:text-base text-cinstit-brown font-semibold">
                        {getDisplayColorLabel(option.label, option.hex)}
                      </span>
                      {option.isCurrent && (
                        <span className="h-2.5 w-2.5 rounded-full bg-cinstit-brown" />
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </ProductDetails>

      {/* Full width specs under everything */}
      <ProductSpecifications
        specifications={product.specifications}
        className="lg:col-span-2"
      />
    </div>
  );
}
