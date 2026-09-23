"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { clearCartAction } from "@/features/commerce/actions/cart";

export default function CartClearButton() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleClear = () => {
    startTransition(async () => {
      try {
        await clearCartAction();
        setError(null);
        setConfirmOpen(false);
        router.refresh();
      } catch {
        setError("Nu am putut goli coșul.");
      }
    });
  };

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        disabled={isPending}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-cinstit-browndeschis transition hover:bg-white/70 hover:text-cinstit-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:opacity-60"
      >
        <Trash2 className="h-4 w-4" />
        Golește coșul
      </button>

      {error ? <p className="mt-1 text-sm text-red-700">{error}</p> : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Golești coșul?"
        description="Toate produsele vor fi scoase din coș."
        confirmLabel="Golește coșul"
        cancelLabel="Renunță"
        tone="danger"
        pending={isPending}
        onConfirm={handleClear}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
