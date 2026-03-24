"use client";

import Link from "next/link";

export default function CheckoutError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="site-container flex min-h-[60vh] flex-col items-center justify-center gap-6 py-20 text-center">
      <div className="space-y-2">
        <h1 className="font-anton text-3xl text-cinstit-brown">
          Eroare la checkout
        </h1>
        <p className="text-sm leading-7 text-cinstit-browndeschis/80">
          A aparut o eroare in procesul de finalizare a comenzii. Cosul tau nu a fost afectat.
        </p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-full bg-cinstit-brown px-6 py-3 text-sm font-semibold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
        >
          Incearca din nou
        </button>
        <Link
          href="/cart"
          className="rounded-full border border-cinstit-brown/15 px-6 py-3 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
        >
          Înapoi la cos
        </Link>
      </div>
    </div>
  );
}
