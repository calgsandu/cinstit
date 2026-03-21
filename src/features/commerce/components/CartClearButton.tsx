"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { clearCartAction } from "@/features/commerce/actions/cart";

export default function CartClearButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleClear = () => {
    startTransition(async () => {
      try {
        await clearCartAction();
        setError(null);
        router.refresh();
      } catch {
        setError("Nu am putut goli cosul.");
      }
    });
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClear}
        disabled={isPending}
        className="inline-flex min-h-[3.25rem] items-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60"
      >
        <Trash2 className="h-5 w-5" />
        <span>Goleste cosul</span>
      </button>

      {error ? (
        <p className="text-sm text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
