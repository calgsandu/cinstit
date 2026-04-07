"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import ProductCard, { type HomeTopProduct } from "./ProductCard";

interface ProductCarouselProps {
  topproducts: HomeTopProduct[];
}

export default function ProductCarousel({ topproducts }: ProductCarouselProps) {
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
      <div
        className="-mx-5 overflow-hidden px-5 pb-4 cursor-grab active:cursor-grabbing sm:-mx-6 sm:px-6 sm:pb-5"
        ref={emblaRef}
      >
        <div className="flex gap-3 py-4 sm:gap-4 md:gap-5 xl:gap-6">
          {topproducts.map((product, index) => (
            <div
              key={product.id}
              className="
                min-w-0
                flex-[0_0_calc(50%-0.375rem)]
                sm:flex-[0_0_calc(50%-0.5rem)]
                md:flex-[0_0_calc((100%-2rem)/3)]
                2xl:flex-[0_0_calc((100%-4.5rem)/4)]
              "
            >
              <ProductCard product={product} priority={index < 2} />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2 flex justify-center gap-4">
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
  const label = direction === "left" ? "Înapoi" : "Inainte";

  return (
    <div className="group relative flex items-center justify-center">
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white/94 text-cinstit-brown shadow-[0_16px_30px_-24px_rgba(78,31,0,0.32)] transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 sm:h-14 sm:w-14
          ${
            disabled
              ? "cursor-not-allowed opacity-35"
              : "cursor-pointer hover:-translate-y-0.5 hover:bg-cinstit-secondary/70 hover:shadow-[0_20px_36px_-26px_rgba(78,31,0,0.4)] active:translate-y-0 active:scale-95"
          }
        `}
      >
        {direction === "left" ? (
          <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
        ) : (
          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
        )}
      </button>
      {!disabled ? (
        <span className="pointer-events-none absolute top-full z-10 mt-2 rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
          {label}
        </span>
      ) : null}
    </div>
  );
}
