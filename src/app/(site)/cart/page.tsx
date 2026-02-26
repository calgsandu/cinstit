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
    <div className="min-h-screen bg-cinstit-main">
      <div className="max-w-[1750px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <nav className="flex items-center gap-2 text-lg mb-6 flex-wrap">
          <Link
            href="/"
            className="text-cinstit-brown hover:text-cinstit-browndeschis font-semibold transition-colors"
          >
            Acasa
          </Link>
          <ChevronRight className="w-5 h-5 text-cinstit-brown" />
          <span className="text-cinstit-browndeschis font-bold">Cosul Meu</span>
        </nav>

        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-cinstit-brown flex items-center gap-3">
            <ShoppingCart className="w-10 h-10 sm:w-12 sm:h-12" />
            Cosul Meu
          </h1>

          {hasItems && (
            <button
              onClick={handleClear}
              disabled={isPending}
              className="flex items-center gap-2 px-4 py-2 bg-cinstit-red text-white font-semibold rounded-xl hover:bg-red-600 transition-colors disabled:opacity-60"
            >
              <Trash2 className="w-5 h-5" />
              <span>Goleste cosul</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </div>
        )}

        {isInitialLoading ? (
          <div className="text-cinstit-brown font-semibold">Se incarca cosul...</div>
        ) : hasItems ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {snapshot.items.map((item) => (
                <div
                  key={item.variantId}
                  className="bg-cinstit-secondary rounded-3xl p-4 sm:p-6 border-2 border-cinstit-browndeschis"
                >
                  <div className="flex gap-4 sm:gap-6">
                    <div className="relative w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0">
                      <Image src={item.image} alt={item.title} fill className="object-contain" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <Link href={`/product/${item.slug}`}>
                        <h3 className="text-lg sm:text-xl font-bold text-cinstit-brown hover:text-cinstit-browndeschis transition-colors line-clamp-2 mb-2">
                          {item.title}
                        </h3>
                      </Link>

                      <p className="text-2xl sm:text-3xl font-extrabold text-cinstit-brown mb-4">
                        {formatPrice(item.price)} LEI
                      </p>

                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2 bg-cinstit-main rounded-xl border-2 border-cinstit-browndeschis">
                          <button
                            onClick={() => handleChangeQuantity(item.variantId, item.quantity - 1)}
                            disabled={isPending}
                            className="p-2 hover:bg-cinstit-browndeschis/20 transition-colors rounded-l-xl disabled:opacity-60"
                          >
                            <Minus className="w-5 h-5 text-cinstit-brown" />
                          </button>
                          <span className="px-4 font-bold text-lg text-cinstit-brown">{item.quantity}</span>
                          <button
                            onClick={() => handleChangeQuantity(item.variantId, item.quantity + 1)}
                            disabled={isPending}
                            className="p-2 hover:bg-cinstit-browndeschis/20 transition-colors rounded-r-xl disabled:opacity-60"
                          >
                            <Plus className="w-5 h-5 text-cinstit-brown" />
                          </button>
                        </div>

                        <button
                          onClick={() => handleRemove(item.variantId)}
                          disabled={isPending}
                          className="flex items-center gap-2 px-4 py-2 text-cinstit-red hover:bg-cinstit-red/10 rounded-xl transition-colors font-semibold disabled:opacity-60"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Sterge</span>
                        </button>
                      </div>
                    </div>

                    <div className="hidden sm:block text-right">
                      <p className="text-sm text-cinstit-browndeschis mb-1">Subtotal</p>
                      <p className="text-2xl font-extrabold text-cinstit-brown">
                        {formatPrice(item.lineTotal)} LEI
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-cinstit-secondary rounded-3xl p-6 border-2 border-cinstit-browndeschis sticky top-24">
                <h2 className="text-2xl font-bold text-cinstit-brown mb-6">Sumar Comanda</h2>

                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-lg">
                    <span className="text-cinstit-browndeschis font-semibold">
                      Produse ({snapshot.totalQuantity})
                    </span>
                    <span className="font-bold text-cinstit-brown">{formatPrice(total)} LEI</span>
                  </div>

                  <div className="flex justify-between text-lg">
                    <span className="text-cinstit-browndeschis font-semibold">Livrare</span>
                    <span className="font-bold text-green-600">GRATUIT</span>
                  </div>

                  <div className="border-t-2 border-cinstit-browndeschis pt-4">
                    <div className="flex justify-between text-xl">
                      <span className="font-bold text-cinstit-brown">Total</span>
                      <span className="font-extrabold text-cinstit-brown text-2xl">
                        {formatPrice(total)} LEI
                      </span>
                    </div>
                  </div>
                </div>

                <button className="w-full bg-cinstit-brown text-cinstit-secondary font-bold text-lg py-4 rounded-2xl hover:bg-cinstit-browndeschis transition-colors shadow-lg">
                  Finalizeaza Comanda
                </button>

                <Link
                  href="/#categorii"
                  className="block text-center mt-4 text-cinstit-brown font-semibold hover:text-cinstit-browndeschis transition-colors"
                >
                  Continua cumparaturile
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-20">
            <ShoppingCart className="w-24 h-24 mx-auto text-cinstit-browndeschis mb-6" />
            <p className="text-3xl font-bold text-cinstit-brown mb-4">Cosul tau este gol</p>
            <p className="text-lg text-cinstit-browndeschis mb-8">
              Adauga produse in cos pentru a le cumpara
            </p>
            <Link
              href="/#categorii"
              className="inline-block px-8 py-4 bg-cinstit-brown text-cinstit-secondary font-bold text-lg rounded-2xl hover:bg-cinstit-browndeschis transition-colors"
            >
              Incepe cumparaturile
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
