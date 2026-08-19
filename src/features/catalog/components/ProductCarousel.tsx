"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import ProductCard, { type HomeTopProduct } from "./ProductCard";

const SLIDE_CLASS =
  "min-w-0 flex-[0_0_calc(50%-0.375rem)] sm:flex-[0_0_calc(50%-0.5rem)] md:flex-[0_0_calc((100%-2.5rem)/3)] lg:flex-[0_0_calc((100%-3.75rem)/4)] xl:flex-[0_0_calc((100%-6rem)/5)]";

interface ProductCarouselProps {
  topproducts: HomeTopProduct[];
  title?: string;
  titleHref?: string;
  prioritizeFirstImages?: boolean;
}

export default function ProductCarousel({
  topproducts,
  title,
  titleHref,
  prioritizeFirstImages = false,
}: ProductCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: false,
    skipSnaps: false,
    dragFree: false,
  });

  const [prevBtnEnabled, setPrevBtnEnabled] = useState(false);
  const [nextBtnEnabled, setNextBtnEnabled] = useState(true);

  const scrollPrev = useCallback(
    () => emblaApi && emblaApi.scrollPrev(),
    [emblaApi]
  );
  const scrollNext = useCallback(
    () => emblaApi && emblaApi.scrollNext(),
    [emblaApi]
  );

  const onSelect = useCallback(
    (api: ReturnType<typeof useEmblaCarousel>[1]) => {
      if (!api) return;
      setPrevBtnEnabled(api.canScrollPrev());
      setNextBtnEnabled(api.canScrollNext());
    },
    []
  );

  useEffect(() => {
    if (!emblaApi) return;

    setTimeout(() => onSelect(emblaApi), 0);

    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <div className="relative overflow-visible">
      {title ? (
        <div className="mb-4 flex items-end justify-between gap-4 md:mb-5">
          <h2 className="section-title min-w-0">
            {titleHref ? (
              <Link href={titleHref} className="transition-colors hover:text-cinstit-browndeschis">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>

          <div className="flex shrink-0 items-center gap-2">
            <NavigationButton
              onClick={scrollPrev}
              disabled={!prevBtnEnabled}
              direction="left"
            />
            <NavigationButton
              onClick={scrollNext}
              disabled={!nextBtnEnabled}
              direction="right"
            />
          </div>
        </div>
      ) : null}

      <div
        className="-mx-5 overflow-hidden px-5 pb-1 cursor-grab active:cursor-grabbing sm:-mx-6 sm:px-6 sm:pb-2"
        ref={emblaRef}
      >
        <div className="flex gap-3 py-3 sm:gap-4 md:gap-5 xl:gap-6">
          {topproducts.map((product, index) => (
            <div key={product.id} className={SLIDE_CLASS}>
              <ProductCard
                product={product}
                priority={prioritizeFirstImages && index < 2}
              />
            </div>
          ))}

          {titleHref ? (
            <div className={SLIDE_CLASS}>
              <Link
                href={titleHref}
                className="group flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-2 px-4 py-6 text-center text-cinstit-brown/55 transition-colors hover:text-cinstit-brown sm:min-w-[220px]"
              >
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                <span className="text-[0.9rem] font-semibold">Vezi toate</span>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function NavigationButton({
  onClick,
  disabled,
  direction,
}: {
  onClick: () => void;
  disabled: boolean;
  direction: "left" | "right";
}) {
  const label = direction === "left" ? "Înapoi" : "Înainte";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white text-cinstit-brown transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 sm:h-11 sm:w-11 ${
        disabled
          ? "cursor-not-allowed opacity-35"
          : "cursor-pointer hover:bg-cinstit-secondary/70"
      }`}
    >
      {direction === "left" ? (
        <ChevronLeft className="h-5 w-5" />
      ) : (
        <ChevronRight className="h-5 w-5" />
      )}
    </button>
  );
}
