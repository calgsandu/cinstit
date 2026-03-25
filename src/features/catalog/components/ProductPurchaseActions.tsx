"use client";

import { useState, useTransition } from "react";
import { Heart, ShoppingCart, Zap } from "lucide-react";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/features/commerce/actions/product";

type ProductPurchaseActionsProps = {
  variantId: number;
  title: string;
  price: number;
  inStock: boolean;
  isWishlisted?: boolean;
};

export default function ProductPurchaseActions({
  variantId,
  title,
  price,
  inStock,
  isWishlisted: initiallyWishlisted,
}: ProductPurchaseActionsProps) {
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(Boolean(initiallyWishlisted));
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleAddToCart = () => {
    startTransition(async () => {
      try {
        await addToCartAction(variantId, 1);
        setIsAddedToCart(true);
      } catch {}
    });
  };

  const handleAddToWishlist = () => {
    startTransition(async () => {
      try {
        const result = await toggleWishlistAction(variantId, isWishlisted);
        setIsWishlisted(result.isWishlisted);
      } catch {}
    });
  };

  return (
    <>
      <div className="pt-1 md:pt-0.5 lg:pt-0.5 xl:pt-1">
        <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_3.5rem]">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isPending || !inStock}
            className={`col-span-2 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-base font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/45 disabled:opacity-60 md:min-h-[50px] md:px-4 md:py-2.5 md:text-[0.94rem] lg:min-h-[52px] lg:px-4 lg:py-2.5 lg:text-[0.96rem] xl:col-span-1 xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-base ${
              isAddedToCart
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
            }`}
          >
            <ShoppingCart className="h-5 w-5" />
            <span>{isAddedToCart ? "Adăugat în coș" : "Adaugă în coș"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsQuickOrderOpen(true)}
            disabled={!inStock}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border border-cinstit-brown/10 bg-cinstit-main/18 px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-main/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60 md:min-h-[50px] md:px-4 md:py-2.5 md:text-[0.94rem] lg:min-h-[52px] lg:px-4 lg:py-2.5 lg:text-[0.96rem] xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-base"
          >
            <Zap className="h-5 w-5 md:h-[1.05rem] md:w-[1.05rem] lg:h-[1.1rem] lg:w-[1.1rem] xl:h-5 xl:w-5" />
            <span>Comandă instant</span>
          </button>

          <button
            type="button"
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
            variantId,
            title,
            price,
          }}
        />
      ) : null}
    </>
  );
}
