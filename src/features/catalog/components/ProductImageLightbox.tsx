"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";

type ProductImageLightboxProps = {
  isOpen: boolean;
  imageCount: number;
  currentIndex: number;
  currentSrc: string;
  title: string;
  images: string[];
  zoom: number;
  onClose: () => void;
  onResetZoom: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSelectImage: (index: number) => void;
  canNavigate: boolean;
};

export default function ProductImageLightbox({
  isOpen,
  imageCount,
  currentIndex,
  currentSrc,
  title,
  images,
  zoom,
  onClose,
  onResetZoom,
  onZoomIn,
  onZoomOut,
  onPrevious,
  onNext,
  onSelectImage,
  canNavigate,
}: ProductImageLightboxProps) {
  if (!isOpen) return null;
  const currentImage = getCatalogImageProps(currentSrc, "lightbox");
  // The gallery already downloaded this exact url, so it paints while the
  // zoomable full-size version is still being derived by Cloudinary.
  const cachedImage = getCatalogImageProps(currentSrc, "productGallery");
  const showCachedLayer = cachedImage.src !== currentImage.src;

  const handleBackdropClick = () => {
    if (zoom > 1) {
      onResetZoom();
      return;
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-[2px]"
      onClick={handleBackdropClick}
    >
      <div className="absolute left-6 top-5 z-10 text-sm font-semibold text-white/92">
        {currentIndex + 1} / {imageCount}
      </div>

      <div className="absolute right-5 top-5 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onZoomOut();
          }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/14 bg-white/8 text-white transition hover:bg-white/12"
          aria-label="Micșorează imaginea"
        >
          <Minus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onZoomIn();
          }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/14 bg-white/8 text-white transition hover:bg-white/12"
          aria-label="Mărește imaginea"
        >
          <Plus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/14 bg-white/8 text-white transition hover:bg-white/12"
          aria-label="Închide galeria"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {canNavigate ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onPrevious();
            }}
            className="absolute left-6 top-1/2 z-10 inline-flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/14 bg-white/8 text-white transition hover:bg-white/12"
            aria-label="Imaginea anterioară"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onNext();
            }}
            className="absolute right-6 top-1/2 z-10 inline-flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/14 bg-white/8 text-white transition hover:bg-white/12"
            aria-label="Imaginea următoare"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        </>
      ) : null}

      <div className="flex h-full w-full items-center justify-center px-20 py-24">
        <div
          className="relative h-full w-full max-w-[1100px] touch-none overscroll-contain"
          onClick={(event) => event.stopPropagation()}
          onWheel={(event) => {
            if (event.deltaY < 0) onZoomIn();
            else onZoomOut();
          }}
        >
          {showCachedLayer ? (
            <Image
              src={cachedImage.src}
              alt=""
              aria-hidden
              fill
              sizes="100vw"
              className="pointer-events-none select-none object-contain transition-transform duration-200"
              style={{ transform: `scale(${zoom})` }}
              unoptimized={cachedImage.unoptimized}
            />
          ) : null}

          <Image
            src={currentImage.src}
            alt={title}
            fill
            sizes="100vw"
            className="pointer-events-none select-none object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
            priority
            unoptimized={currentImage.unoptimized}
          />
        </div>
      </div>

      {imageCount > 1 ? (
        <div
          className="absolute inset-x-0 bottom-7 z-10 flex justify-center px-6"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex max-w-full items-center gap-3 overflow-x-auto rounded-[1.4rem] border border-white/10 bg-white/8 px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {images.map((img, idx) => {
              const thumbImage = getCatalogImageProps(img, "productGalleryThumb");

              return (
                <button
                  key={`${img}-lightbox-${idx}`}
                  type="button"
                  onClick={() => onSelectImage(idx)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border transition ${
                    currentIndex === idx
                      ? "border-cinstit-main bg-white/18"
                      : "border-white/10 bg-white/6 hover:bg-white/10"
                  }`}
                  aria-label={`Selectează imaginea ${idx + 1}`}
                >
                  <Image
                    src={thumbImage.src}
                    alt={`${title} ${idx + 1}`}
                    fill
                    sizes="64px"
                    className="object-contain p-1.5"
                    unoptimized={thumbImage.unoptimized}
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
