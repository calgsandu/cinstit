"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { clearWishlistAction } from "@/features/commerce/actions/wishlist";

export default function WishlistClearButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleClear = () => {
    startTransition(async () => {
      try {
        await clearWishlistAction();
        setError(null);
        router.refresh();
      } catch {
        setError("Nu am putut goli lista de favorite.");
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
        <span>Goleste lista</span>
      </button>

      {error ? (
        <p className="text-sm text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
