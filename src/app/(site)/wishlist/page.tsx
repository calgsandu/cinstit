"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight, Heart, Trash2 } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import {
  clearWishlistAction,
  getWishlistAction,
  removeWishlistItemAction,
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

  const handleRemove = (variantId: number) => {
    startTransition(async () => {
      try {
        const data = await removeWishlistItemAction(variantId);
        setSnapshot(data);
        setError(null);
      } catch {
        setError("Nu am putut sterge produsul din wishlist.");
      }
    });
  };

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

  const hasItems = snapshot.items.length > 0;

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
          <span className="text-cinstit-browndeschis font-bold">Lista Dorinte</span>
        </nav>

        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-cinstit-brown flex items-center gap-3">
            <Heart className="w-10 h-10 sm:w-12 sm:h-12 fill-cinstit-red text-cinstit-red" />
            Lista Dorinte
          </h1>

          {hasItems && (
            <button
              onClick={handleClear}
              disabled={isPending}
              className="flex items-center gap-2 px-4 py-2 bg-cinstit-red text-white font-semibold rounded-xl hover:bg-red-600 transition-colors disabled:opacity-60"
            >
              <Trash2 className="w-5 h-5" />
              <span>Goleste lista</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </div>
        )}

        {isInitialLoading ? (
          <div className="text-cinstit-brown font-semibold">Se incarca wishlist-ul...</div>
        ) : hasItems ? (
          <>
            <div className="mb-6 text-cinstit-brown font-semibold text-lg">
              {snapshot.items.length} produse in lista
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
              {snapshot.items.map((item) => (
                <div key={item.variantId} className="relative flex justify-center">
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
                  />

                  <button
                    onClick={() => handleRemove(item.variantId)}
                    disabled={isPending}
                    className="absolute top-2 right-2 bg-cinstit-red text-white p-2 rounded-full hover:bg-red-600 transition-colors z-10 shadow-lg disabled:opacity-60"
                    title="Sterge din lista"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-20">
            <Heart className="w-24 h-24 mx-auto text-cinstit-browndeschis mb-6" />
            <p className="text-3xl font-bold text-cinstit-brown mb-4">Lista ta de dorinte este goala</p>
            <p className="text-lg text-cinstit-browndeschis mb-8">
              Adauga produse la favorite pentru a le salva aici
            </p>
            <Link
              href="/#categorii"
              className="inline-block px-8 py-4 bg-cinstit-brown text-cinstit-secondary font-bold text-lg rounded-2xl hover:bg-cinstit-browndeschis transition-colors"
            >
              Exploreaza produsele
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
