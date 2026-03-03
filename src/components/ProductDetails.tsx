"use client";

import { useState, useTransition } from "react";
import { ShoppingCart, Heart, Banknote } from "lucide-react";
import type { ProductView } from "@/components/product-types";
import type { ReactNode } from "react";
import { addToCartAction, toggleWishlistAction } from "@/app/(site)/product/actions";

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
        const result = await toggleWishlistAction(
          product.variantId,
          isWishlisted,
        );
        setIsWishlisted(result.isWishlisted);
      } catch {}
    });
  };

  return (
    <div className="flex flex-col items-start text-left">
      <h1 className="w-full text-3xl sm:text-4xl lg:text-5xl font-bold text-cinstit-brown leading-tight mb-3 sm:mb-5">
        {product.title}
      </h1>

      {product.description && (
        <p className="w-full text-cinstit-browndeschis/90 text-base sm:text-lg leading-relaxed mb-5 sm:mb-7">
          {product.description}
        </p>
      )}

      {children}

      <div className="mb-8 sm:mb-10 space-y-2">
        {(product.isDiscounted && product.oldPrice) || discountPct ? (
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {product.isDiscounted && product.oldPrice && (
              <p className="text-cinstit-browndeschis/70 line-through text-base sm:text-lg lg:text-xl leading-none">
                {product.oldPrice} LEI
              </p>
            )}
            {discountPct ? (
              <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs sm:text-sm font-bold bg-cinstit-highlight text-cinstit-brown">
                -{discountPct}% Reducere
              </span>
            ) : null}
          </div>
        ) : null}
        <p
          className={`text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.95] ${
            product.isDiscounted ? "text-cinstit-red" : "text-cinstit-brown"
          }`}
        >
          {product.price} LEI
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-3 w-full">
        <button
          onClick={handleAddToCart}
          disabled={isPending}
          className={`flex items-center justify-center gap-1.5 px-4 sm:px-5 py-3 rounded-full text-base lg:text-base xl:text-lg font-bold transition w-full lg:flex-1 min-h-[56px] disabled:opacity-60 ${
            isAddedToCart
              ? "bg-emerald-600 text-white hover:bg-emerald-700"
              : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
          }`}
        >
          <ShoppingCart size={20} className="lg:w-6 lg:h-6" />
          <span className="whitespace-nowrap">{isAddedToCart ? "Adaugat in cos" : "Adauga in cos"}</span>
        </button>

        <button className="flex items-center justify-center gap-1.5 bg-cinstit-secondary border-2 border-cinstit-brown text-cinstit-brown px-4 sm:px-5 py-3 rounded-full text-base lg:text-base xl:text-lg font-bold hover:bg-cinstit-highlight transition w-full lg:flex-1 min-h-[56px]">
          <Banknote size={20} className="lg:w-6 lg:h-6" />
          <span className="whitespace-nowrap">Comanda instant</span>
        </button>

        <button
          onClick={handleAddToWishlist}
          disabled={isPending}
          className={`py-3.5 lg:px-4 rounded-full transition w-full lg:w-14 flex items-center justify-center gap-2 lg:gap-0 min-h-[56px] disabled:opacity-60 ${
            isWishlisted
              ? "bg-red-50 text-red-600 hover:bg-red-100"
              : "bg-[#E8DCC3] text-cinstit-brown hover:bg-[#E2C99E]"
          }`}
        >
          <Heart size={20} className={`lg:w-6 lg:h-6 ${isWishlisted ? "fill-current" : ""}`} />
          <span className="lg:hidden font-semibold">
            {isWishlisted ? "In wishlist" : "Adauga la favorite"}
          </span>
        </button>
      </div>
    </div>
  );
}
