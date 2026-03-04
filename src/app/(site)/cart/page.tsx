"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, ShoppingCart, Trash2, Plus, Minus } from "lucide-react";
import {
  clearCartAction,
  getCartAction,
  removeCartItemAction,
  setCartItemQuantityAction,
} from "@/app/(site)/cart/actions";
import type { CartSnapshot } from "@/lib/services/cart";

const formatPrice = (price: number) => {
  return price.toLocaleString("ro-RO").replace(/,/g, " ");
};

const EMPTY_SNAPSHOT: CartSnapshot = {
  items: [],
  subtotal: 0,
  totalQuantity: 0,
};

export default function CartPage() {
  const [snapshot, setSnapshot] = useState<CartSnapshot>(EMPTY_SNAPSHOT);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let mounted = true;

    startTransition(async () => {
      try {
        const data = await getCartAction();
        if (!mounted) return;
        setSnapshot(data);
        setError(null);
      } catch {
        if (!mounted) return;
        setError("Nu am putut incarca cosul. Incearca din nou.");
      } finally {
        if (mounted) setIsInitialLoading(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const handleChangeQuantity = (variantId: number, quantity: number) => {
    startTransition(async () => {
      try {
        const data = await setCartItemQuantityAction(variantId, quantity);
        setSnapshot(data);
        setError(null);
      } catch {
        setError("Nu am putut actualiza cantitatea.");
      }
    });
  };

  const handleRemove = (variantId: number) => {
    startTransition(async () => {
      try {
        const data = await removeCartItemAction(variantId);
        setSnapshot(data);
        setError(null);
      } catch {
        setError("Nu am putut sterge produsul din cos.");
      }
    });
  };

  const handleClear = () => {
    startTransition(async () => {
      try {
        const data = await clearCartAction();
        setSnapshot(data);
        setError(null);
      } catch {
        setError("Nu am putut goli cosul.");
      }
    });
  };

  const hasItems = snapshot.items.length > 0;

  const total = useMemo(() => snapshot.subtotal, [snapshot.subtotal]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[18rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[22rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute right-[8%] bottom-[20rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute left-[7%] bottom-[14rem] h-4 w-4 rounded-full bg-cinstit-blue/22" />

      <div className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container relative py-8 sm:py-10 md:py-12">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasa
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Cosul Meu</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-[54rem] space-y-4">
              <p className="section-kicker text-cinstit-browndeschis/78">Comanda in pregatire</p>
              <h1 className="font-anton text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.94] tracking-[0.01em] text-cinstit-brown">
                Cosul Meu
              </h1>
              <p className="max-w-[56ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                Verifica produsele selectate, ajusteaza cantitatile si continua spre
                finalizarea comenzii.
              </p>
            </div>

            {hasItems && (
              <button
                onClick={handleClear}
                disabled={isPending}
                className="inline-flex min-h-[3.25rem] items-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60"
              >
                <Trash2 className="h-5 w-5" />
                <span>Goleste cosul</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="site-container py-10 md:py-14">
        {error && (
          <div className="mb-6 rounded-[1.25rem] border border-red-200 bg-red-50/80 px-4 py-3 text-red-700">
            {error}
          </div>
        )}

        {isInitialLoading ? (
          <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-white/45 px-5 py-6 text-cinstit-brown font-semibold">
            Se incarca cosul...
          </div>
        ) : hasItems ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
            <div className="space-y-4">
              {snapshot.items.map((item) => (
                <div
                  key={item.variantId}
                  className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 p-4 sm:p-5"
                >
                  <div className="grid gap-4 md:grid-cols-[8.5rem_minmax(0,1fr)] xl:grid-cols-[9.5rem_minmax(0,1fr)_10rem] xl:gap-5">
                    <div className="rounded-[1.35rem] bg-cinstit-secondary/75 p-3 sm:p-4">
                      <div className="relative mx-auto h-28 w-28 sm:h-32 sm:w-32">
                        <Image src={item.image} alt={item.title} fill className="object-contain" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3 xl:hidden">
                        <div className="min-w-0 flex-1">
                          <Link href={`/product/${item.slug}`}>
                            <h3 className="mb-2 line-clamp-2 text-lg font-bold leading-snug text-cinstit-brown transition-colors hover:text-cinstit-browndeschis sm:text-xl">
                              {item.title}
                            </h3>
                          </Link>
                          <p className="text-2xl font-extrabold text-cinstit-brown sm:text-[2rem]">
                            {formatPrice(item.price)} LEI
                          </p>
                        </div>

                        <div className="rounded-[1.15rem] bg-cinstit-secondary/75 px-4 py-3 text-left sm:text-right">
                          <p className="mb-1 text-sm text-cinstit-browndeschis">Subtotal</p>
                          <p className="text-xl font-extrabold text-cinstit-brown sm:text-2xl">
                            {formatPrice(item.lineTotal)} LEI
                          </p>
                        </div>
                      </div>

                      <div className="hidden xl:block">
                        <Link href={`/product/${item.slug}`}>
                          <h3 className="mb-2 line-clamp-2 text-xl font-bold leading-snug text-cinstit-brown transition-colors hover:text-cinstit-browndeschis">
                            {item.title}
                          </h3>
                        </Link>
                        <p className="text-[2rem] font-extrabold text-cinstit-brown">
                          {formatPrice(item.price)} LEI
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center gap-3 rounded-full border border-cinstit-brown/10 bg-cinstit-secondary/75 px-2 py-1">
                          <button
                            onClick={() => handleChangeQuantity(item.variantId, item.quantity - 1)}
                            disabled={isPending}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-white disabled:opacity-60"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-[2.5rem] text-center text-base font-bold text-cinstit-brown">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleChangeQuantity(item.variantId, item.quantity + 1)}
                            disabled={isPending}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-cinstit-brown transition hover:bg-white disabled:opacity-60"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>

                        <button
                          onClick={() => handleRemove(item.variantId)}
                          disabled={isPending}
                          className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-cinstit-brown/10 bg-white px-4 py-2 text-sm font-semibold text-cinstit-red transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25 disabled:opacity-60 sm:text-base"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Sterge</span>
                        </button>
                      </div>
                    </div>

                    <div className="hidden xl:flex xl:flex-col xl:items-end xl:justify-between">
                      <div className="rounded-[1.15rem] bg-cinstit-secondary/75 px-4 py-3 text-right">
                        <p className="mb-1 text-sm text-cinstit-browndeschis">Subtotal</p>
                        <p className="text-2xl font-extrabold text-cinstit-brown">
                          {formatPrice(item.lineTotal)} LEI
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <div className="sticky top-24 rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-browndeschis/72">
                  Sumar
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-cinstit-brown">Sumar Comanda</h2>

                <div className="mt-6 space-y-4">
                  <div className="flex justify-between gap-3 text-base">
                    <span className="font-semibold text-cinstit-browndeschis">
                      Produse ({snapshot.totalQuantity})
                    </span>
                    <span className="font-bold text-cinstit-brown">{formatPrice(total)} LEI</span>
                  </div>

                  <div className="flex justify-between gap-3 text-base">
                    <span className="font-semibold text-cinstit-browndeschis">Livrare</span>
                    <span className="font-bold text-emerald-600">GRATUIT</span>
                  </div>

                  <div className="border-t border-cinstit-brown/8 pt-4">
                    <div className="flex justify-between gap-3">
                      <span className="text-lg font-bold text-cinstit-brown">Total</span>
                      <span className="text-2xl font-extrabold text-cinstit-brown">
                        {formatPrice(total)} LEI
                      </span>
                    </div>
                  </div>
                </div>

                <button className="mt-6 inline-flex min-h-[3.5rem] w-full items-center justify-center rounded-full bg-cinstit-brown px-5 py-4 text-lg font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis">
                  Finalizeaza Comanda
                </button>

                <Link
                  href="/#categorii"
                  className="mt-4 inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                >
                  Continua cumparaturile
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-6 py-16 text-center">
            <ShoppingCart className="mx-auto mb-6 h-20 w-20 text-cinstit-browndeschis/75" />
            <p className="mb-4 text-3xl font-bold text-cinstit-brown">Cosul tau este gol</p>
            <p className="mb-8 text-lg text-cinstit-browndeschis">
              Adauga produse in cos pentru a le cumpara.
            </p>
            <Link
              href="/#categorii"
              className="inline-flex min-h-[3.5rem] items-center rounded-full bg-cinstit-brown px-8 py-4 text-lg font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
            >
              Incepe cumparaturile
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
