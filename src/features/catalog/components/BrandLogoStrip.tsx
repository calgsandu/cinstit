"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import type { CategoryBrandOption } from "@/features/catalog/components/CategoryPageClient";

type BrandLogoStripProps = {
  brands: CategoryBrandOption[];
  activeBrands: string[];
  onBrandSelect: (brandName: string) => void;
};

const MIN_BRAND_SLOTS = 8;

const repeatBrands = (brands: CategoryBrandOption[]) => {
  if (brands.length === 0) return [];
  const repeated: CategoryBrandOption[] = [];
  while (repeated.length < MIN_BRAND_SLOTS) {
    repeated.push(...brands);
  }
  return repeated.slice(0, Math.max(MIN_BRAND_SLOTS, brands.length));
};

export default function BrandLogoStrip({
  brands,
  activeBrands,
  onBrandSelect,
}: BrandLogoStripProps) {
  const repeatedBrands = repeatBrands(
    brands.filter((brand) => brand.name.trim() !== ""),
  );

  if (repeatedBrands.length === 0) return null;

  return (
    <section className="relative overflow-hidden rounded-[1.9rem] bg-cinstit-main px-3 py-4 shadow-[0_22px_46px_-34px_rgba(78,31,0,0.38)] sm:px-4 sm:py-4.5">
      <div className="absolute inset-0 pattern-confetti opacity-45" />
      <div className="pointer-events-none absolute -left-10 top-5 h-24 w-24 rounded-full border-4 border-cinstit-secondary/24" />
      <div className="pointer-events-none absolute right-[8%] top-4 h-3 w-3 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute left-[30%] top-[22%] h-3 w-3 rounded-full bg-cinstit-blue/60" />
      <svg
        aria-hidden="true"
        viewBox="0 0 180 80"
        className="pointer-events-none absolute right-[4%] bottom-4 h-8 w-20 text-cinstit-blue/28"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <div className="-mx-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="relative flex min-w-max items-stretch gap-2 px-1 sm:gap-3">
          {repeatedBrands.map((brand, index) => {
            const isActive = activeBrands.includes(brand.name);

            return (
              <button
                key={`${brand.name}-${index}`}
                type="button"
                onClick={() => onBrandSelect(brand.name)}
                className={cn(
                  "group flex h-[4.65rem] min-w-[8.75rem] items-center justify-center rounded-[1.3rem] border px-4 transition-all sm:h-[5rem] sm:min-w-[10rem] sm:px-5",
                  isActive
                    ? "border-cinstit-brown/20 bg-cinstit-secondary/92 text-cinstit-brown shadow-[0_18px_28px_-24px_rgba(78,31,0,0.38)]"
                    : "border-cinstit-brown/6 bg-[#fff8e8]/88 text-cinstit-brown/78 hover:border-cinstit-brown/12 hover:bg-[#fff9ec]",
                )}
                aria-pressed={isActive}
                title={brand.name}
              >
                {brand.logoUrl ? (
                  <Image
                    src={brand.logoUrl}
                    alt={brand.name}
                    width={150}
                    height={56}
                    sizes="(max-width: 640px) 140px, 160px"
                    className="h-auto max-h-9 w-auto max-w-[7rem] object-contain sm:max-h-10 sm:max-w-[7.75rem]"
                  />
                ) : (
                  <span className="text-sm font-semibold sm:text-base">
                    {brand.name}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
