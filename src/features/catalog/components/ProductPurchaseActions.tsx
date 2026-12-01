"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import {
  handleStorefrontActionError,
  showAddedToCartToast,
} from "@/features/commerce/components/CartToast";
import { addToCartAction } from "@/features/commerce/actions/product";
import { formatPrice } from "@/lib/utils";

type ProductPurchaseActionsProps = {
  variantId: number;
  title: string;
  price: number;
  image: string;
  inStock: boolean;
  stockCount?: number;
};

export default function ProductPurchaseActions({
  variantId,
  title,
  price,
  image,
  inStock,
  stockCount,
}: ProductPurchaseActionsProps) {
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);

  const maxQuantity =
    typeof stockCount === "number" && stockCount > 0 ? stockCount : 99;

  // Pagina de produs are ~5000px pe telefon: dupa ce CTA-ul iese din ecran nu
  // mai exista nicio cale de cumparare pana la subsol. Bara sticky apare exact
  // cand butonul principal nu mai e vizibil.
  useEffect(() => {
    const target = actionsRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isAddedToCart) return;

    const timeoutId = window.setTimeout(() => {
      setIsAddedToCart(false);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [isAddedToCart]);

  const changeQuantity = (delta: number) => {
    setQuantity((current) =>
      Math.min(maxQuantity, Math.max(1, current + delta)),
    );
  };

  const handleAddToCart = () => {
    startTransition(async () => {
      try {
        await addToCartAction(variantId, quantity);
        setIsAddedToCart(true);
        showAddedToCartToast({ title, image, price, quantity });
      } catch (error) {
        handleStorefrontActionError(error, "Nu am putut adăuga produsul în coș. Încearcă din nou.");
      }
    });
  };

  return (
    <>
      <div ref={actionsRef} className="space-y-3 pt-1 md:pt-0.5 lg:pt-0.5 xl:pt-1">
        {/* Stepper + „Adauga in cos" pe un rand. Comanda instant a urcat in
            coltul din dreapta al galeriei, langa Favorite, ca pe cardul din
            categorie — aici ramane doar actiunea principala. */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-3 sm:flex">
          {inStock ? (
          <div className="inline-flex min-h-[56px] shrink-0 items-center gap-1 rounded-full border border-cinstit-brown/12 bg-white/60 px-1.5 max-sm:gap-0.5 max-sm:px-1 md:min-h-[50px] lg:min-h-[52px] xl:min-h-[56px]">
            <button
              type="button"
              onClick={() => changeQuantity(-1)}
              disabled={!inStock || quantity <= 1}
              className="flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-cinstit-main/20 disabled:opacity-35 max-sm:w-9"
              aria-label="Scade cantitatea"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span
              aria-live="polite"
              className="min-w-7 text-center text-base font-bold text-cinstit-brown max-sm:min-w-6"
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => changeQuantity(1)}
              disabled={!inStock || quantity >= maxQuantity}
              className="flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-cinstit-main/20 disabled:opacity-35 max-sm:w-9"
              aria-label="Crește cantitatea"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          ) : null}

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isPending || !inStock}
            className={`inline-flex min-h-[56px] w-full min-w-0 items-center justify-center gap-2 rounded-full px-5 py-3 text-base font-bold max-sm:px-3 max-sm:text-[0.95rem] sm:w-auto sm:flex-1 shadow-[0_12px_28px_rgba(91,44,0,0.12)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/45 disabled:opacity-60 md:min-h-[50px] ${inStock ? "" : "col-span-2 !bg-cinstit-brown/10 !text-cinstit-browndeschis/70 !opacity-100 shadow-none"} md:px-4 md:py-2.5 md:text-[0.94rem] lg:min-h-[52px] lg:px-4 lg:py-2.5 lg:text-[0.96rem] xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-base ${
              isAddedToCart
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
            }`}
          >
            {inStock && <ShoppingCart className="h-5 w-5 shrink-0 max-sm:h-[1.1rem] max-sm:w-[1.1rem]" />}
            <span className="whitespace-nowrap">
              {!inStock ? "Stoc epuizat" : isAddedToCart ? "Adăugat în coș" : "Adaugă în coș"}
            </span>
          </button>

        </div>
      </div>

      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-cinstit-brown/10 bg-cinstit-secondary px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_-20px_rgba(78,31,0,0.45)] transition-transform duration-200 ease-out motion-reduce:transition-none lg:hidden ${
          showStickyBar ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showStickyBar}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 shrink">
            <p className="truncate text-[0.72rem] font-semibold text-cinstit-browndeschis/90">
              {title}
            </p>
            <p className="text-lg font-bold leading-tight text-cinstit-brown">
              {formatPrice(price)} lei
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isPending || !inStock || !showStickyBar}
            tabIndex={showStickyBar ? undefined : -1}
            className={`inline-flex min-h-[3rem] flex-1 items-center justify-center gap-2 rounded-full px-4 text-[0.95rem] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/45 disabled:opacity-60 ${
              !inStock
                ? "bg-cinstit-brown/10 text-cinstit-browndeschis/70 disabled:opacity-100"
                : isAddedToCart
                ? "bg-emerald-600 text-white"
                : "bg-cinstit-brown text-cinstit-secondary"
            }`}
          >
            {inStock && <ShoppingCart className="h-[1.1rem] w-[1.1rem] shrink-0" />}
            <span className="whitespace-nowrap">
              {!inStock ? "Stoc epuizat" : isAddedToCart ? "Adăugat" : "Adaugă în coș"}
            </span>
          </button>
        </div>
      </div>

    </>
  );
}
