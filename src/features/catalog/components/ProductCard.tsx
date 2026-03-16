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
  price: number;
  oldPrice?: number;
  image: string;
  isNew: boolean;
  isDiscounted: boolean;
  slug: string;
  isWishlisted?: boolean;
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
  const { title, price, oldPrice, image, isNew, isDiscounted, slug } = product;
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
    <div className="group relative flex h-full min-w-[220px] w-full flex-col overflow-hidden rounded-[1.5rem] bg-white p-5 shadow-[0_24px_50px_-32px_rgba(78,31,0,0.45)] transition-shadow duration-300 hover:shadow-[0_30px_60px_-28px_rgba(78,31,0,0.5)]">
      {isNew && (
        <div className="absolute right-4 top-4 z-10 rounded-full bg-cinstit-main px-3 py-1 text-xs font-bold tracking-[0.14em] text-cinstit-brown">
          NOU
        </div>
      )}

      <Link href={`/product/${slug}`} className="flex h-full flex-col">
        <div className="mb-5 flex min-h-[228px] items-center justify-center rounded-[1.35rem] bg-cinstit-secondary px-3 py-5">
          <div className="relative h-[198px] w-full sm:h-[228px]">
            <Image
              src={image}
              alt={title}
              fill
              className="object-contain transition-transform duration-500 group-hover:scale-[1.02]"
              sizes="(max-width: 768px) 80vw, (max-width: 1200px) 33vw, 25vw"
              priority={priority}
            />
          </div>
        </div>

        <div className="mb-5 space-y-3 px-1">
          <h3 className="min-h-12 text-lg font-semibold leading-snug text-cinstit-browndeschis group-hover:text-cinstit-brown line-clamp-2">
            {title}
          </h3>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-h-[58px] flex-col justify-end">
              {isDiscounted && oldPrice ? (
                <span className="text-sm font-medium text-cinstit-browndeschis/65 line-through">
                  {oldPrice} LEI
                </span>
              ) : null}
              <span
                className={`text-2xl font-extrabold ${
                  isDiscounted && oldPrice ? "text-cinstit-red" : "text-cinstit-brown"
                }`}
              >
                {price} <span className="text-sm font-bold">LEI</span>
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-auto flex items-center gap-2">
        <button
          onClick={handleAddToCart}
          disabled={isPending}
          className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-3 text-[0.95rem] font-bold text-white disabled:opacity-60 ${
            isAddedToCart
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-cinstit-brown hover:bg-cinstit-browndeschis"
          }`}
        >
          <ShoppingCart size={18} className="shrink-0" />
          <span className="whitespace-nowrap">{isAddedToCart ? "În coș" : "Coș"}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsQuickOrderOpen(true)}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-cinstit-brown/10 bg-cinstit-main/18 text-cinstit-brown transition-colors hover:bg-cinstit-main/28"
          aria-label="Comanda rapida"
        >
          <Zap size={20} />
        </button>

        <button
          onClick={handleAddToWishlist}
          disabled={isPending}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full disabled:opacity-60 ${
            isWishlisted
              ? "bg-red-50 text-red-600 hover:bg-red-100"
              : "border border-cinstit-brown/8 bg-cinstit-secondary/75 text-cinstit-browndeschis hover:bg-red-50 hover:text-cinstit-red"
          }`}
          aria-label="Favorite"
        >
          <Heart size={20} className={isWishlisted ? "fill-current" : ""} />
        </button>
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
