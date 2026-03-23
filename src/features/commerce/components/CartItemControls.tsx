"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2 } from "lucide-react";
import {
  removeCartItemAction,
  setCartItemQuantityAction,
} from "@/features/commerce/actions/cart";

type CartItemControlsProps = {
  variantId: number;
  quantity: number;
};

export default function CartItemControls({
  variantId,
  quantity,
}: CartItemControlsProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [optimisticQty, setOptimisticQty] = useOptimistic(quantity);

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
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-3 rounded-full border border-cinstit-brown/10 bg-cinstit-secondary/75 px-2 py-1">
          <button
            type="button"
            onClick={() => updateQuantity(optimisticQty - 1)}
            disabled={isPending || optimisticQty <= 1}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-white disabled:opacity-60"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[2.5rem] text-center text-base font-bold text-cinstit-brown">
            {optimisticQty}
          </span>
          <button
            type="button"
            onClick={() => updateQuantity(optimisticQty + 1)}
            disabled={isPending}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-white disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={removeItem}
          disabled={isPending}
          className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-cinstit-brown/10 bg-white px-4 py-2 text-sm font-semibold text-cinstit-red transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25 disabled:opacity-60 sm:text-base"
        >
          <Trash2 className="h-4 w-4" />
          <span>Sterge</span>
        </button>
      </div>

      {error ? (
        <p className="mt-3 text-sm text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
