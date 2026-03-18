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
        className="-mx-5 overflow-hidden px-5 pb-14 cursor-grab active:cursor-grabbing sm:-mx-6 sm:px-6 sm:pb-16"
        ref={emblaRef}
      >
        <div className="flex gap-4 py-4 md:gap-5 xl:gap-6">
          {topproducts.map((product, index) => (
            <div
              key={product.id}
              className="
                min-w-0
                flex-[0_0_calc(100%-0rem)]
                min-[500px]:flex-[0_0_calc(50%-0.5rem)]
                min-[800px]:flex-[0_0_calc((100%-2rem)/3)]
                2xl:flex-[0_0_calc((100%-4.5rem)/4)]
              "
            >
              <ProductCard product={product} priority={index < 2} />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-4">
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
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full border border-cinstit-brown/10 bg-white p-3 text-cinstit-brown transition shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)]
        ${
          disabled
            ? "opacity-30 cursor-not-allowed"
            : "hover:bg-cinstit-main/30 active:scale-95"
        }
      `}
    >
      {direction === "left" ? (
        <ChevronLeft className="w-6 h-6" />
      ) : (
        <ChevronRight className="w-6 h-6" />
      )}
    </button>
  );
}
