import Image from "next/image";
import Link from "next/link";
import type { HomeTopProduct } from "@/features/catalog/components/ProductCard";
import StorefrontProductCardActions from "@/features/catalog/components/StorefrontProductCardActions";

type StorefrontProductCardProps = {
  product: HomeTopProduct;
  priority?: boolean;
  refreshOnWishlistChange?: boolean;
};

export default function StorefrontProductCard({
  product,
  priority = false,
  refreshOnWishlistChange = false,
}: StorefrontProductCardProps) {
  const { title, price, oldPrice, image, isNew, isDiscounted, slug } = product;
  const variantId = Number(product.id);

  return (
    <div className="group relative flex h-full min-w-[220px] w-full flex-col overflow-visible rounded-[1.5rem] border border-cinstit-brown/7 bg-white px-5 pb-5 pt-4 shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-cinstit-brown/12 hover:shadow-[0_30px_60px_-28px_rgba(78,31,0,0.36)]">
      {isNew ? (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-main px-3 py-1 text-xs font-bold tracking-[0.14em] text-cinstit-brown">
          NOU
        </div>
      ) : null}

      <Link href={`/product/${slug}`} className="flex h-full flex-col">
        <div className="mb-4 flex min-h-[220px] items-center justify-center rounded-[1.35rem] bg-cinstit-secondary px-4 py-4 sm:min-h-[232px]">
          <div className="relative h-[208px] w-full sm:h-[224px]">
            <Image
              src={image}
              alt={title}
              fill
              className="object-contain object-center transition-transform duration-500 group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 80vw, (max-width: 1200px) 33vw, 25vw"
              priority={priority}
            />
          </div>
        </div>

        <div className="mb-6 space-y-4 px-1">
          <h3 className="min-h-[3.8rem] line-clamp-2 text-[1.12rem] font-semibold leading-[1.35] tracking-[-0.015em] text-cinstit-browndeschis transition-colors group-hover:text-cinstit-brown">
            {title}
          </h3>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-h-[4.5rem] flex-col justify-end gap-1">
              {isDiscounted && oldPrice ? (
                <span className="text-[0.92rem] font-medium text-cinstit-browndeschis/58 line-through">
                  {oldPrice} LEI
                </span>
              ) : null}
              <span
                className={`text-[2.1rem] font-black leading-none tracking-[-0.04em] ${
                  isDiscounted && oldPrice ? "text-cinstit-red" : "text-cinstit-brown"
                }`}
              >
                {price} <span className="text-[0.92rem] font-bold tracking-[0.02em]">LEI</span>
              </span>
            </div>
          </div>
        </div>
      </Link>

      <StorefrontProductCardActions
        variantId={variantId}
        title={title}
        price={price}
        initiallyWishlisted={Boolean(product.isWishlisted)}
        refreshOnWishlistChange={refreshOnWishlistChange}
      />
    </div>
  );
}
