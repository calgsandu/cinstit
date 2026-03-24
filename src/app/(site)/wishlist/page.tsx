import Link from "next/link";
import { ChevronRight } from "lucide-react";
import WishlistPageContent from "@/features/commerce/components/WishlistPageContent";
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

      <div className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container relative py-8 sm:py-10 md:py-12">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasa
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Lista Favorite</span>
          </nav>
        </div>
      </div>

      <div className="site-container py-10 md:py-14">
        <WishlistPageContent snapshot={snapshot} recommendations={recommendations} />
      </div>
    </div>
  );
}
