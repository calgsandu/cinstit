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
        setError("Nu am putut scoate produsul din coș.");
      }
    });
  };

  return (
    <div className={cn("mt-3", controlsClassName)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="shrink-0 whitespace-nowrap text-left">
          {hasRewardDiscount ? (
            <>
              <p className="text-sm font-semibold text-cinstit-browndeschis/60 line-through">
                {formatPrice(lineTotal)} LEI
              </p>
              <p className="text-lg font-extrabold leading-none text-emerald-700 tabular-nums sm:text-2xl">
                {finalLineTotal <= 0 ? "Gratuit" : `${formatPrice(finalLineTotal)} LEI`}
              </p>
              {finalLineTotal > 0 ? (
                <p className="mt-1 text-xs font-bold text-emerald-700">
                  1 unitate gratuită
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-lg font-extrabold leading-none text-cinstit-brown tabular-nums sm:text-2xl">
              {formatPrice(lineTotal)} LEI
            </p>
          )}
        </div>

        {/* La cantitatea 1 minusul scoate produsul: un buton separat de
            stergere nu mai incapea langa pret pe 390px. */}
        <div className="inline-flex shrink-0 items-center rounded-full border border-cinstit-brown/10 bg-white/80">
          <button
            type="button"
            onClick={() =>
              optimisticQty <= 1 ? removeItem() : updateQuantity(optimisticQty - 1)
            }
            disabled={isPending}
            aria-label={optimisticQty <= 1 ? "Scoate din coș" : "Scade cantitatea"}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-cinstit-secondary disabled:opacity-60 ${
              optimisticQty <= 1 ? "text-cinstit-red" : "text-cinstit-brown"
            }`}
          >
            {optimisticQty <= 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
          </button>
          <span className="min-w-7 text-center text-base font-bold text-cinstit-brown tabular-nums">
            {optimisticQty}
          </span>
          <button
            type="button"
            onClick={() => updateQuantity(optimisticQty + 1)}
            disabled={isPending}
            aria-label="Crește cantitatea"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-cinstit-secondary disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="mt-3 text-sm text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
