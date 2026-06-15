"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2 } from "lucide-react";
import {
  removeCartItemAction,
  setCartItemQuantityAction,
} from "@/features/commerce/actions/cart";
import { cn } from "@/lib/utils";

const formatPrice = (price: number) => {
  return price.toLocaleString("ro-RO").replace(/,/g, " ");
};

type CartItemControlsProps = {
  variantId: number;
  quantity: number;
  unitPrice: number;
  rewardDiscount?: number;
  controlsClassName?: string;
};

export default function CartItemControls({
  variantId,
  quantity,
  unitPrice,
  rewardDiscount = 0,
  controlsClassName,
}: CartItemControlsProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [optimisticQty, setOptimisticQty] = useOptimistic(quantity);
  const lineTotal = unitPrice * optimisticQty;
  const finalLineTotal = Math.max(0, lineTotal - rewardDiscount);
  const hasRewardDiscount = rewardDiscount > 0;

  const updateQuantity = (newQty: number) => {
    startTransition(async () => {
      setOptimisticQty(newQty);
      try {
        await setCartItemQuantityAction(variantId, newQty);
        setError(null);
        router.refresh();
      } catch {
        setError("Nu am putut actualiza cantitatea.");
      }
    });
  };

  const removeItem = () => {
    startTransition(async () => {
      try {
        await removeCartItemAction(variantId);
        setError(null);
        router.refresh();
      } catch {
        setError("Nu am putut sterge produsul din cos.");
      }
    });
  };

  return (
    <div className={cn("mt-5", controlsClassName)}>
      <div className="flex items-center justify-between gap-2">
        <div className="shrink-0 whitespace-nowrap text-left">
          {hasRewardDiscount ? (
            <>
              <p className="text-sm font-semibold text-cinstit-browndeschis/60 line-through">
                {formatPrice(lineTotal)} LEI
              </p>
              <p className="text-[1.7rem] font-extrabold leading-none text-emerald-700 sm:text-3xl">
                {finalLineTotal <= 0 ? "Gratuit" : `${formatPrice(finalLineTotal)} LEI`}
              </p>
              {finalLineTotal > 0 ? (
                <p className="mt-1 text-xs font-bold text-emerald-700">
                  1 unitate gratuită
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-[1.7rem] font-extrabold leading-none text-cinstit-brown sm:text-3xl">
              {formatPrice(lineTotal)} LEI
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cinstit-brown/10 bg-cinstit-secondary/75 px-1.5 py-1 sm:gap-3 sm:px-2">
            <button
              type="button"
              onClick={() => updateQuantity(optimisticQty - 1)}
              disabled={isPending || optimisticQty <= 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-white disabled:opacity-60 sm:h-10 sm:w-10"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-7 text-center text-sm font-bold text-cinstit-brown sm:min-w-[2.5rem] sm:text-base">
              {optimisticQty}
            </span>
            <button
              type="button"
              onClick={() => updateQuantity(optimisticQty + 1)}
              disabled={isPending}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-white disabled:opacity-60 sm:h-10 sm:w-10"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={removeItem}
            disabled={isPending}
            aria-label="Sterge produsul din cos"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white text-cinstit-red transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25 disabled:opacity-60 sm:h-12 sm:w-12"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="mt-3 text-sm text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
