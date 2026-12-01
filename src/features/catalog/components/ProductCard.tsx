"use client";

import { useEffect, useState, useTransition } from "react";
import { ShoppingCart, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/features/commerce/actions/product";
import QuickOrderIconButton from "@/features/catalog/components/QuickOrderIconButton";
import {
  handleStorefrontActionError,
  showAddedToCartToast,
} from "@/features/commerce/components/CartToast";
import SmartTooltip from "@/components/site/SmartTooltip";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";
import { formatPrice } from "@/lib/utils";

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
  brand?: string;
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
  const { title, price, oldPrice, image, isNew, isDiscounted, slug, brand } = product;
  const inStock = product.inStock !== false;
  const variantId = Number(product.id);
  const cardImage = getCatalogImageProps(image, "productCard");
  // Serverul pune "Fara brand" ca marcaj pentru lipsa, nu ca nume de afisat.
  const brandLabel = brand && brand !== "Fara brand" ? brand : null;
  const discountPct =
    isDiscounted && oldPrice && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : null;
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(Boolean(product.isWishlisted));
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
      } catch (error) {
        handleStorefrontActionError(error, "Nu am putut adăuga produsul în coș. Încearcă din nou.");
      }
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
      } catch (error) {
        handleStorefrontActionError(error, "Nu am putut actualiza Favoritele. Încearcă din nou.");
      }
    });
  };

  return (
    <div className="group relative flex h-full min-w-0 w-full flex-col overflow-visible rounded-[1.25rem] border border-cinstit-brown/7 bg-white px-3 pb-4 pt-3 shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-cinstit-brown/12 hover:shadow-[0_30px_60px_-28px_rgba(78,31,0,0.36)] sm:min-w-[220px] sm:rounded-[1.5rem] sm:px-4 sm:pb-4 sm:pt-3.5">
      {/* Favorite in stanga, Comanda instant in dreapta — simetric. Badge-ul
          (reducere / Nou) coboara sub Instant, in aceeasi coloana din dreapta,
          ca sa nu se bata cap in cap cu butonul. */}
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

      {inStock ? (
        <QuickOrderIconButton
          variantId={variantId}
          title={title}
          price={price}
          image={image}
          className="absolute right-3 top-3 z-20 sm:right-4 sm:top-4"
        />
      ) : null}

      <Link href={`/product/${slug}`} className="flex h-full flex-col">
        {/* Colturile de sus raman pentru actiuni (Favorite, Instant). Eticheta
            e informatie despre produs, nu buton, asa ca sta ca un sticker in
            stanga jos a fotografiei. */}
        <div className="relative mb-2.5 flex min-h-[120px] items-center justify-center rounded-[1rem] bg-white px-2 py-2 sm:mb-3 sm:min-h-[176px] sm:rounded-[1.35rem] sm:px-3 sm:py-3">
          {inStock && discountPct ? (
            <span className="absolute bottom-2 left-2 z-10 rounded-full bg-cinstit-red px-2.5 py-1 text-[0.7rem] font-bold text-white sm:bottom-2.5 sm:left-2.5 sm:px-3 sm:text-xs">
              -{discountPct}%
            </span>
          ) : isNew && inStock ? (
            <span className="absolute bottom-2 left-2 z-10 rounded-full bg-cinstit-main px-2.5 py-1 text-[0.7rem] font-bold text-cinstit-brown sm:bottom-2.5 sm:left-2.5 sm:px-3 sm:text-xs">
              Nou
            </span>
          ) : null}

          {!inStock ? (
            <span className="absolute bottom-2 left-2 z-10 rounded-full bg-cinstit-brown/18 px-2.5 py-1 text-[0.7rem] font-bold text-cinstit-browndeschis sm:bottom-2.5 sm:left-2.5 sm:px-3 sm:text-xs">
              Stoc epuizat
            </span>
          ) : null}

          <div className="relative h-[112px] w-full sm:h-[170px]">
            {!isImageLoaded && (
              <div className="absolute inset-0 animate-pulse rounded-[0.75rem] bg-cinstit-brown/6" />
            )}
            <Image
              src={cardImage.src}
              alt={title}
              fill
              className={`object-contain object-center transition-[transform,opacity] duration-500 group-hover:scale-[1.03] ${!inStock ? "grayscale opacity-40" : ""}`}
              sizes="(max-width: 640px) 50vw, (max-width: 1200px) 33vw, 25vw"
              priority={priority}
              unoptimized={cardImage.unoptimized}
              onLoad={() => setIsImageLoaded(true)}
            />
          </div>
        </div>

        {/* flex-1 + mt-auto pe randul de pret: titlurile de 1 vs 3 randuri
            lasau preturile si butoanele la inaltimi diferite pe acelasi rand. */}
        <div className="mb-3 flex flex-1 flex-col px-0.5 sm:mb-3.5 sm:px-1">
          <div className="mb-2 space-y-1 sm:mb-2.5">
            {brandLabel ? (
              <p className="truncate text-[0.7rem] font-bold text-cinstit-browndeschis/75 sm:text-[0.78rem]">
                {brandLabel}
              </p>
            ) : null}
            <h3 className="line-clamp-2 min-h-[2.4rem] text-[0.95rem] font-semibold leading-[1.25] tracking-[-0.015em] text-cinstit-browndeschis transition-colors group-hover:text-cinstit-brown sm:min-h-[2.66rem] sm:text-[1.02rem] sm:leading-[1.3]">
              {title}
            </h3>
          </div>
          <div className="mt-auto flex items-end justify-between gap-4">
            <div className="flex min-h-[2.2rem] flex-col justify-end gap-0.5 sm:min-h-[3rem]">
              {isDiscounted && oldPrice ? (
                <span className="text-[0.78rem] font-medium text-cinstit-browndeschis/58 line-through sm:text-[0.92rem]">
                  {formatPrice(oldPrice)} lei
                </span>
              ) : null}
              <span
                className={`text-[1.35rem] font-black leading-none tracking-[-0.03em] sm:text-[1.6rem] ${
                  isDiscounted && oldPrice ? "text-cinstit-red" : "text-cinstit-brown"
                }`}
              >
                {formatPrice(price)} <span className="text-[0.8rem] font-bold sm:text-[0.9rem]">lei</span>
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-auto">
        <button
          onClick={handleAddToCart}
          disabled={isPending || !inStock}
          className={`flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-[0.9rem] font-bold transition-colors sm:gap-2 sm:px-4 sm:text-[0.92rem] ${
            !inStock
              ? "cursor-not-allowed bg-cinstit-brown/15 text-cinstit-brown/40"
              : isAddedToCart
                ? "bg-emerald-600 text-white shadow-[0_18px_32px_-26px_rgba(78,31,0,0.7)] hover:bg-emerald-700"
                : "bg-cinstit-brown text-white shadow-[0_18px_32px_-26px_rgba(78,31,0,0.7)] hover:bg-cinstit-browndeschis"
          }`}
        >
          <ShoppingCart size={18} className="shrink-0" />
          <span className="whitespace-nowrap">{isAddedToCart ? "În coș" : "Adaugă în coș"}</span>
        </button>
      </div>

    </div>
  );
}
