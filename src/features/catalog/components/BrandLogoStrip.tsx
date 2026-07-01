"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import type { CategoryBrandOption } from "@/features/catalog/components/CategoryPageClient";
import { getBrandLogoStripItems } from "@/features/catalog/brand-logo-strip";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";

type BrandLogoStripProps = {
  brands: CategoryBrandOption[];
  activeBrands: string[];
  onBrandSelect: (brandName: string) => void;
};

export default function BrandLogoStrip({
  brands,
  activeBrands,
  onBrandSelect,
}: BrandLogoStripProps) {
  const brandItems = getBrandLogoStripItems(brands, activeBrands);

  if (brandItems.length === 0) return null;

  return (
    <section className="rounded-[1.9rem] bg-[#fff7df] px-3 py-4 sm:px-4 sm:py-4.5">
      <div className="-mx-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex min-w-max items-center gap-6 px-2 sm:gap-8">
          {brandItems.map((brand, index) => {
            const isActive = activeBrands.includes(brand.name);
            const logoImage = brand.logoUrl
              ? getCloudinaryImageProps(brand.logoUrl, "brandLogo")
              : null;

            return (
              <button
                key={`${brand.name}-${index}`}
                type="button"
                onClick={() => onBrandSelect(brand.name)}
                className={cn(
                  "group relative flex h-12 min-w-[7.5rem] items-center justify-center rounded-full border px-3 transition-all sm:h-14 sm:min-w-[8.75rem] sm:px-4",
                  isActive
                    ? "border-cinstit-brown/18 bg-white/75 text-cinstit-brown shadow-[0_12px_24px_-20px_rgba(78,31,0,0.28)]"
                    : "border-transparent bg-transparent text-cinstit-brown/72 hover:border-cinstit-brown/10 hover:bg-white/45 hover:text-cinstit-brown",
                )}
                aria-pressed={isActive}
                title={brand.name}
              >
                {brand.logoUrl && brand.shouldRenderImage ? (
                  <Image
                    src={logoImage?.src ?? brand.logoUrl}
                    alt={brand.name}
                    width={150}
                    height={56}
                    sizes="(max-width: 640px) 140px, 160px"
                    className="h-auto max-h-8 w-auto max-w-[6.75rem] object-contain sm:max-h-9 sm:max-w-[7.5rem]"
                    unoptimized={logoImage?.unoptimized ?? false}
                  />
                ) : (
                  <span className="max-w-[7.5rem] truncate text-sm font-semibold sm:text-base">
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
