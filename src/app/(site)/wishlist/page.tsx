"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight, Heart, Trash2 } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import {
  clearWishlistAction,
  getWishlistAction,
} from "@/app/(site)/wishlist/actions";
import type { WishlistSnapshot } from "@/lib/services/wishlist";

const EMPTY_SNAPSHOT: WishlistSnapshot = {
  items: [],
};

export default function WishlistPage() {
  const [snapshot, setSnapshot] = useState<WishlistSnapshot>(EMPTY_SNAPSHOT);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let mounted = true;

    startTransition(async () => {
      try {
        const data = await getWishlistAction();
        if (!mounted) return;
        setSnapshot(data);
        setError(null);
      } catch {
        if (!mounted) return;
        setError("Nu am putut incarca wishlist-ul. Incearca din nou.");
      } finally {
        if (mounted) setIsInitialLoading(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const handleClear = () => {
    startTransition(async () => {
      try {
        const data = await clearWishlistAction();
        setSnapshot(data);
        setError(null);
      } catch {
        setError("Nu am putut goli wishlist-ul.");
      }
    });
  };

  const handleWishlistChange = (variantId: number, isWishlisted: boolean) => {
    if (isWishlisted) return;
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.variantId !== variantId),
    }));
  };

  const hasItems = snapshot.items.length > 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[16rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[20rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[8%] bottom-[22rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute right-[8%] bottom-[16rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <div className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container relative py-8 sm:py-10 md:py-12">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasa
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Lista Dorinte</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-[50rem] space-y-4">
              <p className="section-kicker text-cinstit-browndeschis/78">Favorite salvate</p>
              <h1 className="font-anton text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.94] tracking-[0.01em] text-cinstit-brown">
                Lista Dorinte
              </h1>
              <p className="max-w-[54ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                Pastreaza aici produsele pe care vrei sa le compari, sa le urmaresti
                sau sa le comanzi mai tarziu.
              </p>
            </div>

            {hasItems && (
              <button
                onClick={handleClear}
                disabled={isPending}
                className="inline-flex min-h-[3.25rem] items-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-60"
              >
                <Trash2 className="h-5 w-5" />
                <span>Goleste lista</span>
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
            Se incarca wishlist-ul...
          </div>
        ) : hasItems ? (
          <>
            <div className="mb-6 flex items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/78">
                Produse salvate
              </p>
              <div className="rounded-full bg-cinstit-highlight/45 px-4 py-2 text-sm font-semibold text-cinstit-brown sm:text-base">
                {snapshot.items.length} produse in lista
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {snapshot.items.map((item) => (
                <div key={item.variantId}>
                  <ProductCard
                    product={{
                      id: String(item.variantId),
                      title: item.title,
                      price: item.price,
                      oldPrice: item.oldPrice,
                      image: item.image,
                      isNew: item.isNew,
                      isDiscounted: item.isDiscounted,
                      slug: item.slug,
                      isWishlisted: true,
                    }}
                    onWishlistChange={(isWishlisted) =>
                      handleWishlistChange(item.variantId, isWishlisted)
                    }
                  />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-6 py-16 text-center">
            <Heart className="mx-auto mb-6 h-20 w-20 text-cinstit-browndeschis/75" />
            <p className="mb-4 text-3xl font-bold text-cinstit-brown">Lista ta de dorinte este goala</p>
            <p className="mb-8 text-lg text-cinstit-browndeschis">
              Adauga produse la favorite pentru a le salva aici.
            </p>
            <Link
              href="/#categorii"
              className="inline-flex min-h-[3.5rem] items-center rounded-full bg-cinstit-brown px-8 py-4 text-lg font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
            >
              Exploreaza produsele
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
