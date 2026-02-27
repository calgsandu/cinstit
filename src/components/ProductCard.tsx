"use client";

import { useState, useTransition } from "react";
import { ShoppingCart, Info, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { addToCartAction, addToWishlistAction } from "@/app/(site)/product/actions";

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
};

export default function ProductCard({
  product,
  priority = false,
}: ProductCardProps) {
  const { title, price, oldPrice, image, isNew, isDiscounted, slug } = product;
  const variantId = Number(product.id);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(Boolean(product.isWishlisted));
  const [isPending, startTransition] = useTransition();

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
        await addToWishlistAction(variantId);
        setIsWishlisted(true);
      } catch {}
    });
  };

  return (
    <div className="w-full max-w-[300px] min-w-[220px] h-full bg-cinstit-secondary rounded-3xl p-4 flex flex-col justify-between relative shadow-md border-2 border-cinstit-browndeschis overflow-hidden">
      {isNew && (
        <div className="absolute top-4 right-4 bg-cinstit-blue text-cinstit-secondary text-sm font-bold px-3 py-1 rounded-md z-10 shadow-sm">
          NOU
        </div>
      )}

      <Link href={`/product/${slug}`} className="flex flex-col h-full group">
        <div className="relative w-full h-[200px] sm:h-[240px] flex items-center justify-center mb-4">
          <div className="relative w-full h-full">
            <Image
              src={image}
              alt={title}
              fill
              className="object-contain drop-shadow-md"
              sizes="(max-width: 768px) 80vw, (max-width: 1200px) 33vw, 25vw"
              priority={priority}
            />
          </div>
        </div>

        <div className="px-1 mb-2">
          <h3 className="text-base sm:text-lg font-semibold leading-snug text-cinstit-browndeschis group-hover:text-cinstit-brown transition-colors line-clamp-2 min-h-12">
            {title}
          </h3>
        </div>
      </Link>

      <div className="mt-auto space-y-4">
        <div className="flex flex-col items-center min-h-[60px] justify-center">
          {isDiscounted && oldPrice && (
            <span className="text-cinstit-browndeschis line-through text-sm font-medium">
              {oldPrice} LEI
            </span>
          )}
          <span
            className={`text-3xl font-extrabold ${
              isDiscounted ? "text-cinstit-red" : "text-cinstit-brown"
            }`}
          >
            {price} <span className="text-xl">LEI</span>
          </span>
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            onClick={handleAddToCart}
            disabled={isPending}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm disabled:opacity-60 ${
              isAddedToCart
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
            }`}
          >
            <ShoppingCart size={18} />
            <span className="hidden sm:inline">{isAddedToCart ? "In cos" : "Cos"}</span>
          </button>

          <Link href={`/product/${slug}`}>
            <button
              className="bg-[#E8DCC3] p-2.5 rounded-full hover:bg-[#E2C99E] text-cinstit-brown transition"
              aria-label="Detalii"
            >
              <Info size={20} />
            </button>
          </Link>

          <button
            onClick={handleAddToWishlist}
            disabled={isPending}
            className={`p-2.5 rounded-full transition disabled:opacity-60 ${
              isWishlisted
                ? "text-red-600 bg-red-50 hover:bg-red-100"
                : "text-cinstit-browndeschis hover:text-cinstit-red hover:bg-red-50"
            }`}
            aria-label="Favorite"
          >
            <Heart size={20} className={isWishlisted ? "fill-current" : ""} />
          </button>
        </div>

      </div>
    </div>
  );
}
