"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import type { ProductView } from "@/features/catalog/product-types";
import ProductDetails from "@/features/catalog/components/ProductDetails";
import ProductImageLightbox from "@/features/catalog/components/ProductImageLightbox";
import ProductSpecifications from "@/features/catalog/components/ProductSpecifications";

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

const getSelectorLabel = (
  attributeName: string,
  option: { label: string; value: string; hex?: string },
) => {
  if (option.hex) {
    return getDisplayColorLabel(option.label || option.value, option.hex);
  }
  return option.label || option.value || attributeName;
};

export default function ProductContent({ product }: Props) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [product.slug]);

  const images = useMemo(() => {
    const list = product.images?.length ? product.images : [product.image];
    // filter out any empty strings just in case
    return list.filter(Boolean);
  }, [product.image, product.images]);

  const [selectedImage, setSelectedImage] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const thumbnailRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const safeSelectedIndex =
    images.length > 0 ? Math.min(selectedImage, images.length - 1) : 0;
  const mainSrc = images[safeSelectedIndex] ?? product.image;
  const imageCount = images.length;
  const canNavigateImages = imageCount > 1;

  const showPreviousImage = () => {
    if (!canNavigateImages) return;
    setSelectedImage((current) =>
      current === 0 ? imageCount - 1 : current - 1,
    );
  };

  const showNextImage = () => {
    if (!canNavigateImages) return;
    setSelectedImage((current) =>
      current === imageCount - 1 ? 0 : current + 1,
    );
  };

  const openLightbox = (index = safeSelectedIndex) => {
    setSelectedImage(index);
    setZoom(1);
    setIsLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
    setZoom(1);
  };

  const resetZoom = () => setZoom(1);
  const zoomIn = () => setZoom((current) => Math.min(4, Number((current + 0.25).toFixed(2))));
  const zoomOut = () => setZoom((current) => Math.max(1, Number((current - 0.25).toFixed(2))));

  useEffect(() => {
    if (!isLightboxOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") showPreviousImage();
      if (event.key === "ArrowRight") showNextImage();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen, imageCount]);

  useEffect(() => {
    thumbnailRefs.current[safeSelectedIndex]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [safeSelectedIndex]);

  return (
    <MotionProvider>
      <div className="space-y-14 md:space-y-18 xl:space-y-24">
      <section className="grid grid-cols-1 items-start gap-7 md:grid-cols-[minmax(0,46%)_minmax(0,54%)] md:gap-6 lg:grid-cols-[minmax(0,44%)_minmax(0,56%)] lg:gap-8 xl:grid-cols-[minmax(0,46%)_minmax(0,54%)] xl:gap-14">
        <div className="space-y-5">
          <div className="relative mx-auto w-full max-w-[22rem] overflow-hidden rounded-[1.25rem] bg-white p-1.5 sm:max-w-[24rem] sm:p-2.5 md:max-w-none md:p-2 lg:p-2 xl:p-3">
            <div className="relative aspect-[351/427] md:aspect-[351/404] xl:aspect-[351/390] w-full">
              <div className="pointer-events-none absolute inset-x-[20%] bottom-7 h-12 rounded-full bg-cinstit-brown/14 blur-2xl" />
              <button
                type="button"
                onClick={() => openLightbox()}
                className="absolute inset-0 cursor-zoom-in rounded-[1rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
                aria-label="Deschide galeria imaginilor"
              >
                <Image
                  src={mainSrc}
                  alt={product.title}
                  fill
                  sizes="(max-width: 640px) 22rem, (max-width: 768px) 24rem, (max-width: 1024px) 42vw, (max-width: 1536px) 40vw, 38vw"
                  className="scale-[0.9] object-contain object-top px-2 pt-1 pb-14 drop-shadow-[0_24px_28px_rgba(78,31,0,0.18)] sm:px-3 sm:pt-2 sm:pb-18 md:px-2.5 md:pt-1.5 md:pb-16 lg:px-3 lg:pt-2 lg:pb-18 xl:px-4 xl:pb-20"
                  priority
                />
              </button>
            </div>

            {canNavigateImages && (
              <>
                <button
                  type="button"
                  onClick={showPreviousImage}
                  aria-label="Imaginea anterioara"
                  className="absolute left-4 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-cinstit-brown/8 bg-white/72 text-cinstit-brown/70 transition hover:bg-white/88 hover:text-cinstit-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={showNextImage}
                  aria-label="Imaginea urmatoare"
                  className="absolute right-4 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-cinstit-brown/8 bg-white/72 text-cinstit-brown/70 transition hover:bg-white/88 hover:text-cinstit-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            {imageCount > 0 && (
              <div className="absolute inset-x-0 bottom-4 px-3 sm:bottom-5 sm:px-4 md:bottom-4 md:px-2.5 lg:bottom-5 xl:bottom-6">
                <div className="mx-auto flex max-w-full snap-x snap-mandatory items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3 md:gap-2">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    ref={(element) => {
                      thumbnailRefs.current[idx] = element;
                    }}
                    onClick={() => setSelectedImage(idx)}
                    className={`relative h-15 w-15 shrink-0 snap-center overflow-hidden rounded-lg border bg-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 sm:h-[4.25rem] sm:w-[4.25rem] md:h-[4.15rem] md:w-[4.15rem] lg:h-[4.5rem] lg:w-[4.5rem] ${
                      safeSelectedIndex === idx
                        ? "border-cinstit-brown/45 bg-white"
                        : "border-cinstit-brown/10 hover:border-cinstit-brown/25"
                    }`}
                    aria-label={`Select image ${idx + 1}`}
                    aria-pressed={safeSelectedIndex === idx}
                    type="button"
                  >
                    <Image
                      src={img}
                      alt={`${product.title} ${idx + 1}`}
                      fill
                      sizes="(max-width: 640px) 64px, (max-width: 768px) 80px, 96px"
                      className="object-contain p-2"
                    />
                  </button>
                ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <Reveal delay={0.08} className="relative">
          <div className="pointer-events-none absolute -left-1 top-3 h-3 w-14 rounded-full bg-cinstit-red/18 md:hidden" />
          <div className="pointer-events-none absolute right-2 top-0 h-4 w-4 rounded-full bg-cinstit-blue/24 md:hidden" />
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="pointer-events-none absolute right-10 top-8 h-8 w-8 text-cinstit-main/55 md:hidden"
          >
            <path
              d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
              fill="currentColor"
            />
          </svg>
          <ProductDetails product={product}>
            {product.variantSelectors.length > 0 && (
              <div className="space-y-5">
                {product.variantSelectors.map((group) => (
                  <div key={group.attributeSlug} className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-cinstit-browndeschis/80">
                      {group.attributeName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      {group.options.map((option) =>
                        option.hex ? (
                          <Link
                            key={`${group.attributeSlug}-${option.variantSlug}-${option.value}`}
                            href={`/product/${option.variantSlug}`}
                            className={`inline-flex min-h-[3rem] items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/40 sm:text-base ${
                              option.isCurrent
                                ? "border-cinstit-brown bg-cinstit-highlight/35 text-cinstit-brown"
                                : "border-cinstit-brown/15 bg-white/60 text-cinstit-brown hover:border-cinstit-brown/35 hover:bg-white"
                            }`}
                            aria-label={`Alege ${group.attributeName.toLowerCase()} ${getSelectorLabel(group.attributeName, option)}`}
                            title={getSelectorLabel(group.attributeName, option)}
                          >
                            <span
                              className="h-6 w-6 rounded-full border border-cinstit-browndeschis/20"
                              style={{ backgroundColor: option.hex }}
                            />
                            <span>{getSelectorLabel(group.attributeName, option)}</span>
                          </Link>
                        ) : (
                          <Link
                            key={`${group.attributeSlug}-${option.variantSlug}-${option.value}`}
                            href={`/product/${option.variantSlug}`}
                            className={`inline-flex min-h-[3rem] items-center rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/40 sm:text-base ${
                              option.isCurrent
                                ? "border-cinstit-brown bg-cinstit-highlight/35 text-cinstit-brown"
                                : "border-cinstit-brown/15 bg-white/60 text-cinstit-brown hover:border-cinstit-brown/35 hover:bg-white"
                            }`}
                            aria-label={`Alege ${group.attributeName.toLowerCase()} ${getSelectorLabel(group.attributeName, option)}`}
                            title={getSelectorLabel(group.attributeName, option)}
                          >
                            {getSelectorLabel(group.attributeName, option)}
                          </Link>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ProductDetails>
        </Reveal>
      </section>

      <Reveal delay={0.1} className="relative border-t border-cinstit-brown/8 pt-10 md:pt-14">
        <div className="pointer-events-none absolute -top-2 left-[8%] h-3 w-12 rounded-full bg-cinstit-main/36" />
        <div className="pointer-events-none absolute top-4 right-[6%] h-4 w-4 rounded-full bg-cinstit-blue/24" />
        <ProductSpecifications
          specifications={product.specifications}
          className="w-full"
        />
      </Reveal>
      </div>

      <ProductImageLightbox
        isOpen={isLightboxOpen}
        imageCount={imageCount}
        currentIndex={safeSelectedIndex}
        currentSrc={mainSrc}
        title={product.title}
        images={images}
        zoom={zoom}
        onClose={closeLightbox}
        onResetZoom={resetZoom}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onPrevious={showPreviousImage}
        onNext={showNextImage}
        onSelectImage={(index) => {
          setSelectedImage(index);
          setZoom(1);
        }}
        canNavigate={canNavigateImages}
      />
    </MotionProvider>
  );
}
