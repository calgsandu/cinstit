"use client";

import { useState, useTransition } from "react";
import { ShoppingCart, Zap, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/features/commerce/actions/product";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";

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
  animationIndex?: number;
};

export default function ProductCard({
  product,
  priority = false,
  onWishlistChange,
  animationIndex = 0,
}: ProductCardProps) {
  const { title, description, price, oldPrice, image, isNew, isDiscounted, slug } = product;
  const inStock = product.inStock !== false;
  const variantId = Number(product.id);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(Boolean(product.isWishlisted));
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  void animationIndex;

  const handleAddToCart = () => {
    if (!Number.isInteger(variantId) || variantId <= 0) return;
    startTransition(async () => {
      try {
        await addToCartAction(variantId, 1);
        setIsAddedToCart(true);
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
      } catch {}
    });
  };

  return (
    <div className="group relative flex h-full min-w-[220px] w-full flex-col overflow-visible rounded-[1.5rem] border border-cinstit-brown/7 bg-white px-5 pb-5 pt-4 shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-cinstit-brown/12 hover:shadow-[0_30px_60px_-28px_rgba(78,31,0,0.36)]">
      {isNew && inStock && (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-main px-3 py-1 text-xs font-bold tracking-[0.14em] text-cinstit-brown">
          NOU
        </div>
      )}
      {!inStock && (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-brown/18 px-3 py-1 text-xs font-bold tracking-[0.14em] text-cinstit-browndeschis">
          Stoc epuizat
        </div>
      )}

      <Link href={`/product/${slug}`} className="flex h-full flex-col">
        <div className="mb-4 flex min-h-[220px] items-center justify-center rounded-[1.35rem] bg-cinstit-secondary px-4 py-4 sm:min-h-[232px]">
          <div className="relative h-[208px] w-full sm:h-[224px]">
            <Image
              src={image}
              alt={title}
              fill
              className={`object-contain object-center transition-transform duration-500 group-hover:scale-[1.03] ${!inStock ? "opacity-40 grayscale" : ""}`}
              sizes="(max-width: 768px) 80vw, (max-width: 1200px) 33vw, 25vw"
              priority={priority}
            />
          </div>
        </div>

        <div className="mb-6 px-1">
          <div className="mb-3 space-y-1">
            <h3 className="line-clamp-2 text-[1.12rem] font-semibold leading-[1.35] tracking-[-0.015em] text-cinstit-browndeschis transition-colors group-hover:text-cinstit-brown sm:text-[1.35rem]">
              {title}
            </h3>
            {description ? (
              <p className="line-clamp-2 text-[0.8rem] leading-[1.45] text-cinstit-browndeschis/60 sm:text-[0.85rem]">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-h-[4.5rem] flex-col justify-end gap-1">
              {isDiscounted && oldPrice ? (
                <span className="text-[0.92rem] font-medium text-cinstit-browndeschis/58 line-through">
                  {oldPrice} LEI
                </span>
              ) : null}
              <span
                className={`text-[2.1rem] font-black leading-none tracking-[-0.04em] sm:text-[2.4rem] ${
                  isDiscounted && oldPrice ? "text-cinstit-red" : "text-cinstit-brown"
                }`}
              >
                {price} <span className="text-[0.92rem] font-bold tracking-[0.02em] sm:text-[1rem]">LEI</span>
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-auto flex items-center gap-2.5">
        <button
          onClick={handleAddToCart}
          disabled={isPending || !inStock}
          className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-3.5 py-3 text-[1rem] font-bold transition-colors ${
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
            onClick={() => setIsQuickOrderOpen(true)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-cinstit-brown/12 bg-cinstit-main/14 text-cinstit-brown transition-colors hover:bg-cinstit-main/24"
            aria-label="Comandă instant"
          >
            <Zap size={20} />
          </button>
          <span className="pointer-events-none absolute top-full left-1/2 z-20 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover/quick:opacity-100">
            Comandă instant
          </span>
        </div>

        <div className="group/wishlist relative shrink-0">
          <button
            onClick={handleAddToWishlist}
            disabled={isPending}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
              isWishlisted
                ? "bg-red-50 text-red-600 hover:bg-red-100"
                : "border border-cinstit-brown/10 bg-cinstit-secondary/72 text-cinstit-browndeschis hover:bg-red-50 hover:text-cinstit-red"
            }`}
            aria-label={isWishlisted ? "Scoate din Favorite" : "Adaugă la Favorite"}
          >
            <Heart size={20} className={isWishlisted ? "fill-current" : ""} />
          </button>
          <span className="pointer-events-none absolute top-full left-1/2 z-20 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover/wishlist:opacity-100">
            {isWishlisted ? "În Favorite" : "Adaugă la Favorite"}
          </span>
        </div>
      </div>

      {isQuickOrderOpen ? (
        <QuickOrderDialog
          open={isQuickOrderOpen}
          onClose={() => setIsQuickOrderOpen(false)}
          product={{
            variantId,
            title,
            price,
          }}
        />
      ) : null}
    </div>
  );
}
