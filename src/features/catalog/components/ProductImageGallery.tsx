"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductImageLightbox from "@/features/catalog/components/ProductImageLightbox";
import ProductWishlistButton from "@/features/catalog/components/ProductWishlistButton";
import QuickOrderIconButton from "@/features/catalog/components/QuickOrderIconButton";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";

type ProductImageGalleryProps = {
  title: string;
  image: string;
  images: string[];
  variantId?: number;
  isWishlisted?: boolean;
  price?: number;
  inStock?: boolean;
};

export default function ProductImageGallery({
  title,
  image,
  images: initialImages,
  variantId,
  isWishlisted,
  price,
  inStock,
}: ProductImageGalleryProps) {
  const images = useMemo(() => {
    const list = initialImages.length > 0 ? initialImages : [image];
    return list.filter(Boolean);
  }, [image, initialImages]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const thumbnailRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const safeSelectedIndex =
    images.length > 0 ? Math.min(selectedImage, images.length - 1) : 0;
  const mainSrc = images[safeSelectedIndex] ?? image;
  const mainImage = getCatalogImageProps(mainSrc, "productGallery");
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

  // Switching thumbnails swaps the src of a live <img>, and the browser keeps
  // showing the previous frame until the new file lands. Warming the gallery
  // sized files once the page is idle makes every switch a cache hit.
  useEffect(() => {
    if (images.length < 2) return;

    const warm = () => {
      for (const source of images) {
        const { src, unoptimized } = getCatalogImageProps(source, "productGallery");
        // Optimized sources are served through /_next/image under a url we
        // cannot rebuild here, so warming them would fetch the wrong file.
        if (!unoptimized) continue;
        const preloader = new window.Image();
        preloader.src = src;
      }
    };

    const timeoutId = window.setTimeout(warm, 400);
    return () => window.clearTimeout(timeoutId);
  }, [images]);

  useEffect(() => {
    thumbnailRefs.current[safeSelectedIndex]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [safeSelectedIndex]);

  return (
    <>
      <div className="space-y-5">
        <div className="relative w-full overflow-hidden rounded-[1.25rem] bg-white p-1.5 sm:p-2.5 md:mx-auto md:max-w-[31rem] md:p-2 lg:max-w-none lg:p-2 xl:p-3">
          {typeof variantId === "number" ? (
            <ProductWishlistButton
              variantId={variantId}
              initiallyWishlisted={isWishlisted}
              className="absolute left-4 top-4 z-20 h-11 w-11 bg-transparent shadow-none sm:left-5 sm:top-5 sm:h-12 sm:w-12"
            />
          ) : null}

          {/* Comanda instant sta in coltul opus favoritelor, la fel ca pe cardul
              din categorie. E scurtatura, nu actiunea principala: aceea ramane
              „Adauga in cos" sub galerie. */}
          {typeof variantId === "number" && typeof price === "number" && inStock ? (
            <QuickOrderIconButton
              variantId={variantId}
              title={title}
              price={price}
              image={mainSrc}
              className="absolute right-4 top-4 z-20 sm:right-5 sm:top-5"
              sizeClassName="h-10 w-10 sm:h-11 sm:w-11"
              iconClassName="h-[1.05rem] w-[1.05rem] sm:h-[1.15rem] sm:w-[1.15rem]"
            />
          ) : null}

          {/* Pe telefon galeria e plafonata la 44vh ca titlul si pretul sa intre
              in primul ecran; imaginea se scaleaza dupa inaltime (h-full +
              aspect), nu dupa latime, ca sa nu iasa din container. */}
          <div className="relative flex h-[min(26.75rem,44vh)] w-full items-center justify-center sm:h-[29.25rem] md:h-[31rem] xl:aspect-[351/390] xl:h-auto">
            <div className="relative aspect-[351/427] h-full w-auto max-w-full sm:h-auto sm:w-full sm:max-w-[24rem] md:h-[88%] md:w-[88%] md:max-w-[26rem] lg:h-full lg:w-full lg:max-w-none">
              <button
                type="button"
                onClick={() => openLightbox()}
                className="absolute inset-0 cursor-zoom-in rounded-[1rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
                aria-label="Deschide galeria imaginilor"
              >
                <Image
                  src={mainImage.src}
                  alt={title}
                  fill
                  sizes="(max-width: 640px) 22rem, (max-width: 768px) 24rem, (max-width: 1024px) 42vw, (max-width: 1536px) 40vw, 38vw"
                  className={`scale-[0.9] object-contain object-top ${inStock === false ? "opacity-45 grayscale" : ""} px-2 pb-14 pt-1 sm:px-3 sm:pb-18 sm:pt-2 md:px-4 md:pb-14 md:pt-3 lg:px-3 lg:pb-18 lg:pt-2 xl:px-4 xl:pb-20`}
                  priority
                  unoptimized={mainImage.unoptimized}
                />
              </button>
              {inStock === false ? (
                <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cinstit-brown px-5 py-2.5 text-base font-bold text-cinstit-secondary shadow-lg">
                  Stoc epuizat
                </span>
              ) : null}
            </div>
          </div>

          {canNavigateImages ? (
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
          ) : null}

          {imageCount > 0 ? (
            <div className="absolute inset-x-0 bottom-4 flex justify-center px-3 sm:bottom-5 sm:px-4 md:bottom-4 md:px-2.5 lg:bottom-5 xl:bottom-6">
              <div className="inline-flex max-w-full snap-x snap-mandatory items-center justify-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3 md:gap-2">
                {images.map((img, idx) => {
                  const thumbImage = getCatalogImageProps(img, "productGalleryThumb");

                  return (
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
                        src={thumbImage.src}
                        alt={`${title} ${idx + 1}`}
                        fill
                        sizes="(max-width: 640px) 64px, (max-width: 768px) 80px, 96px"
                        className="object-contain p-2"
                        unoptimized={thumbImage.unoptimized}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ProductImageLightbox
        isOpen={isLightboxOpen}
        imageCount={imageCount}
        currentIndex={safeSelectedIndex}
        currentSrc={mainSrc}
        title={title}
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
    </>
  );
}
