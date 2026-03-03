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
    dragFree: true,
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
    <div className="relative">
      <div
        className="overflow-hidden cursor-grab active:cursor-grabbing"
        ref={emblaRef}
      >
        <div className="flex gap-4 py-4">
          {topproducts.map((product, index) => (
            <div
              key={product.id}
              className="
                min-w-0
                flex-[0_0_82%]
                xs:flex-[0_0_72%]
                sm:flex-[0_0_48%]
              "
            >
              <ProductCard product={product} priority={index < 2} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-4 mt-6 md:hidden">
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
