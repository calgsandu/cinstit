"use client";

import { useState, useTransition } from "react";
import type { ReactNode } from "react";
import { Heart, ShoppingCart, Zap } from "lucide-react";
import type { ProductView } from "@/features/catalog/product-types";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/features/commerce/actions/product";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";

interface ProductDetailsProps {
  product: ProductView;
  children?: ReactNode;
}

export default function ProductDetails({
  product,
  children,
}: ProductDetailsProps) {
  const oldPriceNumber = product.oldPrice ? Number(product.oldPrice) : null;
  const priceNumber = Number(product.price);
  const discountPct =
    oldPriceNumber && oldPriceNumber > priceNumber
      ? Math.round(((oldPriceNumber - priceNumber) / oldPriceNumber) * 100)
      : null;

  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(Boolean(product.isWishlisted));
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleAddToCart = () => {
    startTransition(async () => {
      try {
        await addToCartAction(product.variantId, 1);
        setIsAddedToCart(true);
      } catch {}
    });
  };

  const handleAddToWishlist = () => {
    startTransition(async () => {
      try {
        const result = await toggleWishlistAction(product.variantId, isWishlisted);
        setIsWishlisted(result.isWishlisted);
      } catch {}
    });
  };

  return (
    <section className="flex flex-col gap-6 text-left md:gap-5 lg:gap-7 xl:gap-8">
      <div className="space-y-3 md:space-y-2.5 lg:space-y-3.5 xl:space-y-4">
        <h1 className="text-[clamp(1.95rem,2.8vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-cinstit-brown [text-wrap:balance] md:text-[clamp(2rem,4vw,2.7rem)] lg:text-[clamp(2.2rem,3.2vw,3.2rem)] xl:text-[clamp(1.95rem,2.8vw,3rem)]">
          {product.title}
        </h1>

        {product.description && (
          <p className="max-w-[58ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg md:text-[0.98rem] md:leading-6 lg:text-[1.02rem] lg:leading-7 xl:text-lg">
            {product.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:gap-2.5 lg:gap-2.5 xl:gap-3">
        <div className="rounded-2xl border border-cinstit-brown/8 bg-white/40 px-3 py-3 sm:px-4 md:px-3 md:py-2.5 lg:px-3.5 lg:py-2.5 xl:px-4 xl:py-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/80 sm:text-xs sm:tracking-[0.18em]">
            Disponibilitate
          </p>
          <p className="mt-2 text-sm font-semibold text-cinstit-brown sm:text-base md:text-[0.95rem] lg:text-[0.95rem] xl:text-base">
            {product.inStock ? `${product.stockCount} in stoc` : "Stoc epuizat"}
          </p>
        </div>

        <div className="rounded-2xl border border-cinstit-brown/8 bg-white/40 px-3 py-3 sm:px-4 md:px-3 md:py-2.5 lg:px-3.5 lg:py-2.5 xl:px-4 xl:py-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/80 sm:text-xs sm:tracking-[0.18em]">
            Livrare
          </p>
          <p className="mt-2 text-sm font-semibold text-cinstit-brown sm:text-base md:text-[0.95rem] lg:text-[0.95rem] xl:text-base">
            Rapida si sigura
          </p>
        </div>
      </div>

      {children}

      <div className="space-y-3 pt-1 md:space-y-2.5 lg:space-y-2.5 xl:pt-2 xl:space-y-3">
        {(product.isDiscounted && product.oldPrice) || discountPct ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {product.isDiscounted && product.oldPrice && (
              <p className="text-base leading-none text-cinstit-browndeschis/65 line-through sm:text-lg">
                {product.oldPrice} LEI
              </p>
            )}
            {discountPct ? (
              <span className="text-sm font-semibold text-cinstit-red">
                -{discountPct}% reducere
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="inline-flex flex-col">
          <p
            className={`text-5xl font-bold leading-[0.92] tracking-[-0.055em] sm:text-6xl md:text-[3.35rem] lg:text-[3.7rem] xl:text-[4.25rem] ${
              product.isDiscounted ? "text-cinstit-red" : "text-cinstit-brown"
            }`}
          >
            {product.price} LEI
          </p>
          <span className="mt-4 h-2 w-32 rounded-full bg-cinstit-main/80" />
        </div>
      </div>

      <div className="pt-1 md:pt-0.5 lg:pt-0.5 xl:pt-1">
        <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_3.5rem]">
        <button
          onClick={handleAddToCart}
          disabled={isPending || !product.inStock}
          className={`inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-base font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/45 disabled:opacity-60 col-span-2 md:min-h-[50px] md:px-4 md:py-2.5 md:text-[0.94rem] lg:min-h-[52px] lg:px-4 lg:py-2.5 lg:text-[0.96rem] xl:col-span-1 xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-base ${
            isAddedToCart
              ? "bg-emerald-600 text-white hover:bg-emerald-700"
              : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
          }`}
        >
          <ShoppingCart className="h-5 w-5" />
          <span>{isAddedToCart ? "Adaugat in cos" : "Adauga in cos"}</span>
        </button>

          <button
            type="button"
            onClick={() => setIsQuickOrderOpen(true)}
            disabled={!product.inStock}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border border-cinstit-brown/10 bg-cinstit-main/18 px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-main/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60 md:min-h-[50px] md:px-4 md:py-2.5 md:text-[0.94rem] lg:min-h-[52px] lg:px-4 lg:py-2.5 lg:text-[0.96rem] xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-base"
          >
            <Zap className="h-5 w-5 md:h-[1.05rem] md:w-[1.05rem] lg:h-[1.1rem] lg:w-[1.1rem] xl:h-5 xl:w-5" />
            <span>Comanda instant</span>
          </button>

          <button
            onClick={handleAddToWishlist}
            disabled={isPending}
            className={`inline-flex min-h-[56px] w-full items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60 md:min-h-[50px] lg:min-h-[52px] xl:min-h-[56px] ${
              isWishlisted
                ? "bg-red-50 text-red-600 hover:bg-red-100"
                : "border border-cinstit-brown/8 bg-cinstit-secondary/75 text-cinstit-browndeschis hover:bg-red-50 hover:text-cinstit-red"
            }`}
            aria-label="Favorite"
            aria-pressed={isWishlisted}
          >
            <Heart className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      {isQuickOrderOpen ? (
        <QuickOrderDialog
          open={isQuickOrderOpen}
          onClose={() => setIsQuickOrderOpen(false)}
          product={{
            variantId: product.variantId,
            title: product.title,
            price: priceNumber,
          }}
        />
      ) : null}
    </section>
  );
}
