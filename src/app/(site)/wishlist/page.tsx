import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { WishlistPageContent } from "@/features/commerce";
import { getRecommendedProductsForVariantIds } from "@/features/catalog/server";
import { getWishlistSnapshot } from "@/features/commerce/server";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lista de Favorite | Cinstit",
  robots: { index: false, follow: false },
};

export default async function WishlistPage() {
  const userId = await getExistingEffectiveUserId();
  const snapshot = userId ? await getWishlistSnapshot(userId) : { items: [] };
  const hasItems = snapshot.items.length > 0;
  const recommendations = await getRecommendedProductsForVariantIds({
    sourceVariantIds: snapshot.items.map((item) => item.variantId),
    wishlistedVariantIds: new Set(snapshot.items.map((item) => item.variantId)),
    limit: 8,
  });
  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[16rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[20rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[8%] bottom-[22rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute right-[8%] bottom-[16rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <div className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className={`site-container relative pt-8 sm:pt-10 md:pt-12 ${hasItems ? "pb-3 sm:pb-4 md:pb-5" : "pb-8 sm:pb-10 md:pb-12"}`}>
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasa
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Lista Favorite</span>
          </nav>

          {hasItems ? (
            <div className="space-y-5">
              <p className="section-kicker text-cinstit-browndeschis/78">
                Favorite salvate
              </p>
              <h1 className="font-anton text-[clamp(2.8rem,6vw,5.75rem)] leading-[0.94] tracking-[0.01em] text-cinstit-brown">
                Listă Favorite
              </h1>
              <p className="text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                Păstrează aici produsele pe care vrei să le compari, să le urmărești
                sau să le comanzi mai târziu.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <div className={`site-container pb-10 md:pb-14 ${hasItems ? "pt-0" : "pt-10 md:pt-14"}`}>
        <WishlistPageContent snapshot={snapshot} recommendations={recommendations} />
      </div>
    </div>
  );
}
