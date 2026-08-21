"use client";

import { useEffect, useState, useTransition } from "react";
import { Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";
import { showAddedToCartToast } from "@/features/commerce/components/CartToast";
import { addToCartAction } from "@/features/commerce/actions/product";

type ProductPurchaseActionsProps = {
  variantId: number;
  title: string;
  price: number;
  image: string;
  inStock: boolean;
  stockCount?: number;
};

// ponytail: sub acest prag aratam cate bucati mai sunt; peste el nu spunem nimic.
const LOW_STOCK_THRESHOLD = 5;

export default function ProductPurchaseActions({
  variantId,
  title,
  price,
  image,
  inStock,
  stockCount,
}: ProductPurchaseActionsProps) {
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();

  const maxQuantity =
    typeof stockCount === "number" && stockCount > 0 ? stockCount : 99;
  const isLowStock =
    inStock &&
    typeof stockCount === "number" &&
    stockCount > 0 &&
    stockCount <= LOW_STOCK_THRESHOLD;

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
      } catch {}
    });
  };

  return (
    <>
      <div className="space-y-3 pt-1 md:pt-0.5 lg:pt-0.5 xl:pt-1">
        {isLowStock ? (
          <p className="text-sm font-semibold text-cinstit-red">
            Ultimele {stockCount} bucăți în stoc
          </p>
        ) : null}

        {/* Pe telefon cele trei controale nu incap pe un rand: „Adauga in cos" se
            rupea in doua randuri si butonul crestea la ~110px. Grila da stepper +
            CTA pe primul rand si Instant pe al doilea, pe toata latimea.
            Ierarhia o duce contrastul (plin maro vs. sters), nu latimea: Instant
            ramane usor de atins fiindca e calea de comanda fara cont, dar e mai
            scund si mai palid ca sa nu concureze cu CTA-ul. */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-3 sm:flex">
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

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isPending || !inStock}
            className={`inline-flex min-h-[56px] w-full min-w-0 items-center justify-center gap-2 rounded-full px-5 py-3 text-base font-bold max-sm:px-3 max-sm:text-[0.95rem] sm:w-auto sm:flex-1 shadow-[0_12px_28px_rgba(91,44,0,0.12)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/45 disabled:opacity-60 md:min-h-[50px] md:px-4 md:py-2.5 md:text-[0.94rem] lg:min-h-[52px] lg:px-4 lg:py-2.5 lg:text-[0.96rem] xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-base ${
              isAddedToCart
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
            }`}
          >
            <ShoppingCart className="h-5 w-5 shrink-0 max-sm:h-[1.1rem] max-sm:w-[1.1rem]" />
            <span className="whitespace-nowrap">
              {isAddedToCart ? "Adăugat în coș" : "Adaugă în coș"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsQuickOrderOpen(true)}
            disabled={!inStock}
            className="col-span-2 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border border-cinstit-brown/10 sm:col-auto sm:w-auto sm:shrink-0 bg-cinstit-main/14 px-5 py-3 text-sm font-semibold text-cinstit-brown max-sm:min-h-[48px] max-sm:bg-cinstit-main/10 max-sm:py-2.5 max-sm:text-[0.82rem] transition hover:bg-cinstit-main/24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60 md:min-h-[50px] md:px-4 md:py-2.5 md:text-[0.88rem] lg:min-h-[52px] lg:px-4.5 lg:py-2.5 lg:text-[0.9rem] xl:min-h-[56px] xl:px-5 xl:py-3 xl:text-sm"
          >
            <Zap className="h-[1.05rem] w-[1.05rem] max-sm:h-4 max-sm:w-4 md:h-4 md:w-4 lg:h-[1.05rem] lg:w-[1.05rem] xl:h-[1.05rem] xl:w-[1.05rem]" />
            <span>Instant</span>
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
            image,
          }}
        />
      ) : null}
    </>
  );
}
