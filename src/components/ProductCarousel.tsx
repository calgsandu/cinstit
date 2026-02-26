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
    align: "center",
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
    <div className="relative max-w-7xl mx-auto">
      <div className="absolute top-1/2 -left-4 z-10 -translate-y-1/2 hidden md:block">
        <NavigationButton
          onClick={scrollPrev}
          disabled={!prevBtnEnabled}
          direction="left"
        />
      </div>
      <div className="absolute top-1/2 -right-4 z-10 -translate-y-1/2 hidden md:block">
        <NavigationButton
          onClick={scrollNext}
          disabled={!nextBtnEnabled}
          direction="right"
        />
      </div>

      <div
        className="overflow-hidden cursor-grab active:cursor-grabbing"
        ref={emblaRef}
      >
        <div className="flex gap-6 py-8">
          {topproducts.map((product) => (
            <div
              key={product.id}
              className="
                flex-[0_0_60%]
                sm:flex-[0_0_45%]     
                md:flex-[0_0_33%]       
                lg:flex-[0_0_24%]      
                xl:flex-[0_0_22%]    
                min-w-0 

              "
            >
              <ProductCard product={product} />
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
      className={`bg-cinstit-brown text-cinstit-secondary p-3 rounded-full transition shadow-lg
        ${
          disabled
            ? "opacity-30 cursor-not-allowed"
            : "hover:bg-cinstit-browndeschis active:scale-95"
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
