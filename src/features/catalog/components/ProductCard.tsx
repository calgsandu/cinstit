"use client";

import { useEffect, useState, useTransition } from "react";
import { ShoppingCart, Zap, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/features/commerce/actions/product";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";
import { showAddedToCartToast } from "@/features/commerce/components/CartToast";
import SmartTooltip from "@/components/site/SmartTooltip";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";

export type HomeTopProduct = {
  id: string;
  title: string;
  description?: string | null;
  price: number;
  oldPrice?: number;
  image: string;
  isNew: boolean;
  isDiscounted: boolean;
  slug: string;
  isWishlisted?: boolean;
  inStock?: boolean;
};

type ProductCardProps = {
  product: HomeTopProduct;
  priority?: boolean;
  onWishlistChange?: (isWishlisted: boolean) => void;
  refreshOnWishlistChange?: boolean;
};

export default function ProductCard({
  product,
  priority = false,
  onWishlistChange,
  refreshOnWishlistChange = false,
}: ProductCardProps) {
  const { title, description, price, oldPrice, image, isNew, isDiscounted, slug } = product;
  const inStock = product.inStock !== false;
  const variantId = Number(product.id);
  const cardImage = getCatalogImageProps(image, "productCard");
  const discountPct =
    isDiscounted && oldPrice && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : null;
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(Boolean(product.isWishlisted));
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [suppressQuickOrderTooltip, setSuppressQuickOrderTooltip] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (!isAddedToCart) return;

    const timeoutId = window.setTimeout(() => {
      setIsAddedToCart(false);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [isAddedToCart]);

  const handleAddToCart = () => {
    if (!Number.isInteger(variantId) || variantId <= 0) return;
    startTransition(async () => {
      try {
        await addToCartAction(variantId, 1);
        setIsAddedToCart(true);
        showAddedToCartToast({ title, image, price, quantity: 1 });
        router.refresh();
      } catch {}
    });
  };

  const handleAddToWishlist = () => {
    if (!Number.isInteger(variantId) || variantId <= 0) return;
    startTransition(async () => {
      try {
        const result = await toggleWishlistAction(variantId, isWishlisted);
        setIsWishlisted(result.isWishlisted);
        onWishlistChange?.(result.isWishlisted);
        if (refreshOnWishlistChange) {
          router.refresh();
        }
      } catch {}
    });
  };

  return (
    <div className="group relative flex h-full min-w-0 w-full flex-col overflow-visible rounded-[1.25rem] border border-cinstit-brown/7 bg-white px-3 pb-4 pt-3 shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-cinstit-brown/12 hover:shadow-[0_30px_60px_-28px_rgba(78,31,0,0.36)] sm:min-w-[220px] sm:rounded-[1.5rem] sm:px-4 sm:pb-4 sm:pt-3.5">
      <div className="group/wishlist absolute left-3 top-3 z-20 sm:left-4 sm:top-4">
        <button
          onClick={handleAddToWishlist}
          disabled={isPending}
          className={`flex h-9 w-9 items-center justify-center rounded-full shadow-[0_14px_26px_-20px_rgba(78,31,0,0.45)] transition-colors disabled:opacity-60 sm:h-12 sm:w-12 ${
            isWishlisted
              ? "bg-red-50 text-red-600"
              : "border border-cinstit-brown/10 bg-white/92 text-cinstit-browndeschis"
          }`}
          aria-label={isWishlisted ? "Scoate din Favorite" : "Adaugă la Favorite"}
        >
          <Heart size={18} className={isWishlisted ? "fill-current sm:h-5 sm:w-5" : "sm:h-5 sm:w-5"} />
        </button>
        <SmartTooltip>
          {isWishlisted ? "În Favorite" : "Adaugă la Favorite"}
        </SmartTooltip>
      </div>

      {inStock && discountPct ? (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-red px-3 py-1 text-xs font-bold text-white">
          -{discountPct}%
        </div>
      ) : isNew && inStock ? (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-main px-3 py-1 text-xs font-bold text-cinstit-brown">
          Nou
        </div>
      ) : null}
      {!inStock && (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-brown/18 px-3 py-1 text-xs font-bold text-cinstit-browndeschis">
          Stoc epuizat
        </div>
      )}

      <Link href={`/product/${slug}`} className="flex h-full flex-col">
        <div className="mb-2.5 flex min-h-[120px] items-center justify-center rounded-[1rem] bg-white px-2 py-2 sm:mb-3 sm:min-h-[176px] sm:rounded-[1.35rem] sm:px-3 sm:py-3">
          <div className="relative h-[112px] w-full sm:h-[170px]">
            {!isImageLoaded && (
              <div className="absolute inset-0 animate-pulse rounded-[0.75rem] bg-cinstit-brown/6" />
            )}
            <Image
              src={cardImage.src}
              alt={title}
              fill
              className={`object-contain object-center transition-[transform,opacity] duration-500 group-hover:scale-[1.03] ${!inStock ? "grayscale" : ""} ${isImageLoaded ? (inStock ? "opacity-100" : "opacity-40") : "opacity-0"}`}
              sizes="(max-width: 640px) 50vw, (max-width: 1200px) 33vw, 25vw"
              priority={priority}
              unoptimized={cardImage.unoptimized}
              onLoad={() => setIsImageLoaded(true)}
            />
          </div>
        </div>

        <div className="mb-3 px-0.5 sm:mb-3.5 sm:px-1">
          <div className="mb-2 space-y-1 sm:mb-2.5">
            <h3 className="line-clamp-2 text-[0.95rem] font-semibold leading-[1.25] tracking-[-0.015em] text-cinstit-browndeschis transition-colors group-hover:text-cinstit-brown sm:text-[1.02rem] sm:leading-[1.3]">
              {title}
            </h3>
            {description ? (
              <p className="line-clamp-2 text-[0.72rem] leading-[1.35] text-cinstit-browndeschis/60 max-sm:hidden sm:text-[0.8rem] sm:leading-[1.4]">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-h-[2.2rem] flex-col justify-end gap-0.5 sm:min-h-[3rem]">
              {isDiscounted && oldPrice ? (
                <span className="text-[0.78rem] font-medium text-cinstit-browndeschis/58 line-through sm:text-[0.92rem]">
                  {oldPrice} LEI
                </span>
              ) : null}
              <span
                className={`text-[1.35rem] font-black leading-none tracking-[-0.03em] sm:text-[1.6rem] ${
                  isDiscounted && oldPrice ? "text-cinstit-red" : "text-cinstit-brown"
                }`}
              >
                {price} <span className="text-[0.7rem] font-bold tracking-[0.02em] sm:text-[0.8rem]">LEI</span>
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-auto flex items-center gap-2 sm:gap-2.5">
        <button
          onClick={handleAddToCart}
          disabled={isPending || !inStock}
          className={`flex min-h-11 min-w-0 flex-[1_1_auto] items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-[0.9rem] font-bold transition-colors sm:min-h-11 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[0.92rem] ${
            !inStock
              ? "cursor-not-allowed bg-cinstit-brown/15 text-cinstit-brown/40"
              : isAddedToCart
                ? "bg-emerald-600 text-white shadow-[0_18px_32px_-26px_rgba(78,31,0,0.7)] hover:bg-emerald-700"
                : "bg-cinstit-brown text-white shadow-[0_18px_32px_-26px_rgba(78,31,0,0.7)] hover:bg-cinstit-browndeschis"
          }`}
        >
          <ShoppingCart size={18} className="shrink-0" />
          <span className="whitespace-nowrap">{isAddedToCart ? "În coș" : "Coș"}</span>
        </button>

        <div className="group/quick relative shrink-0">
          <button
            type="button"
            disabled={!inStock}
            onClick={() => {
              if (!inStock) return;
              setSuppressQuickOrderTooltip(true);
              setIsQuickOrderOpen(true);
            }}
            onPointerLeave={() => setSuppressQuickOrderTooltip(false)}
            onBlur={() => {
              if (!isQuickOrderOpen) {
                setSuppressQuickOrderTooltip(false);
              }
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-cinstit-brown/12 bg-cinstit-main/14 text-cinstit-brown transition-colors hover:bg-cinstit-main/24 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-cinstit-main/14 sm:h-11 sm:w-11"
            aria-label={inStock ? "Comandă instant" : "Stoc epuizat"}
          >
            <Zap size={18} className="sm:h-5 sm:w-5" />
          </button>
          {inStock && !isQuickOrderOpen && !suppressQuickOrderTooltip ? (
            <SmartTooltip>Comandă instant</SmartTooltip>
          ) : null}
        </div>
      </div>

      {isQuickOrderOpen ? (
        <QuickOrderDialog
          open={isQuickOrderOpen}
          onClose={() => {
            setIsQuickOrderOpen(false);
            setSuppressQuickOrderTooltip(true);
          }}
          product={{
            variantId,
            title,
            price,
            image,
          }}
        />
      ) : null}
    </div>
  );
}
