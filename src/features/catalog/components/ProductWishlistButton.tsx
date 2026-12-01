"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import SmartTooltip from "@/components/site/SmartTooltip";
import { toggleWishlistAction } from "@/features/commerce/actions/product";
import { handleStorefrontActionError } from "@/features/commerce/components/CartToast";

type ProductWishlistButtonProps = {
  variantId: number;
  initiallyWishlisted?: boolean;
  className?: string;
};

export default function ProductWishlistButton({
  variantId,
  initiallyWishlisted = false,
  className = "",
}: ProductWishlistButtonProps) {
  const [isWishlisted, setIsWishlisted] = useState(Boolean(initiallyWishlisted));
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    startTransition(async () => {
      try {
        const result = await toggleWishlistAction(variantId, isWishlisted);
        setIsWishlisted(result.isWishlisted);
      } catch (error) {
        handleStorefrontActionError(error, "Nu am putut actualiza Favoritele. Încearcă din nou.");
      }
    });
  };

  return (
    <div className={`group/wishlist relative ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={isPending}
        className={`inline-flex h-12 w-12 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60 sm:h-13 sm:w-13 ${
          isWishlisted
            ? "bg-red-50 text-red-600 hover:bg-red-100"
            : "border border-cinstit-brown/8 bg-white/92 text-cinstit-browndeschis hover:bg-red-50 hover:text-cinstit-red"
        }`}
        aria-label={isWishlisted ? "Scoate din Favorite" : "Adaugă la Favorite"}
        aria-pressed={isWishlisted}
      >
        <Heart className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`} />
      </button>
      <SmartTooltip>
        {isWishlisted ? "În Favorite" : "Adaugă la Favorite"}
      </SmartTooltip>
    </div>
  );
}
