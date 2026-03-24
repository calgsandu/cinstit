"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, ShoppingCart, Zap } from "lucide-react";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/features/commerce/actions/product";

type StorefrontProductCardActionsProps = {
  variantId: number;
  title: string;
  price: number;
  initiallyWishlisted?: boolean;
  refreshOnWishlistChange?: boolean;
};

export default function StorefrontProductCardActions({
  variantId,
  title,
  price,
  initiallyWishlisted = false,
  refreshOnWishlistChange = false,
}: StorefrontProductCardActionsProps) {
  const router = useRouter();
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(initiallyWishlisted);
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
        if (refreshOnWishlistChange) {
          router.refresh();
        }
      } catch {}
    });
  };

  return (
    <>
      <div className="mt-auto flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isPending}
          className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-3.5 py-3 text-[1rem] font-bold text-white shadow-[0_18px_32px_-26px_rgba(78,31,0,0.7)] transition-colors disabled:opacity-60 ${
            isAddedToCart
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-cinstit-brown hover:bg-cinstit-browndeschis"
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
            aria-label="Comanda instant"
          >
            <Zap size={20} />
          </button>
          <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover/quick:opacity-100">
            Comandă instant
          </span>
        </div>

        <div className="group/wishlist relative shrink-0">
          <button
            type="button"
            onClick={handleAddToWishlist}
            disabled={isPending}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
              isWishlisted
                ? "bg-red-50 text-red-600 hover:bg-red-100"
                : "border border-cinstit-brown/10 bg-cinstit-secondary/72 text-cinstit-browndeschis hover:bg-red-50 hover:text-cinstit-red"
            }`}
            aria-label={isWishlisted ? "Scoate din Favorite" : "Adauga la Favorite"}
          >
            <Heart size={20} className={isWishlisted ? "fill-current" : ""} />
          </button>
          <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover/wishlist:opacity-100">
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
    </>
  );
}
