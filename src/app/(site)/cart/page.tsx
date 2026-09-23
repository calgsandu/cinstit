import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import { CartPageContent } from "@/features/commerce";
import {
  getCartSnapshot,
  getCheckoutActivePayment,
  setCartSelectedReward,
  getWishlistSnapshot,
} from "@/features/commerce/server";
import { getRecommendedProductsForVariantIds } from "@/features/catalog/server";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coș de cumpărături",
  robots: { index: false, follow: false },
};

type CartPageProps = {
  searchParams?: Promise<{ reward?: string }>;
};

export default async function CartPage({ searchParams }: CartPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const userId = await getExistingEffectiveUserId();
  const snapshot = userId
    ? await getCartSnapshot(userId)
    : { items: [], subtotal: 0, totalQuantity: 0, appliedReward: null };
  if (userId && resolvedSearchParams.reward) {
    try {
      await setCartSelectedReward(userId, resolvedSearchParams.reward);
    } catch {
      // Keep the last valid cart reward when a stale reward URL is opened.
    }
    redirect("/cart");
  }
  const wishlistSnapshot = userId
    ? await getWishlistSnapshot(userId)
    : { items: [] };
  const activePayment = userId
    ? await getCheckoutActivePayment(userId)
    : null;
  const recommendations = await getRecommendedProductsForVariantIds({
    sourceVariantIds: snapshot.items.map((item) => item.variantId),
    wishlistedVariantIds: new Set(
      wishlistSnapshot.items.map((item) => item.variantId),
    ),
    limit: 8,
  });
  const hasItems = snapshot.items.length > 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className={`site-container relative pt-8 sm:pt-10 md:pt-12 ${hasItems ? "pb-3 sm:pb-4 md:pb-5" : "pb-8 sm:pb-10 md:pb-12"}`}>
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasă
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Coșul meu</span>
          </nav>

          {hasItems ? <h1 className="display-title">Coșul meu</h1> : null}
        </div>
      </div>

      <div className={`site-container pb-10 md:pb-14 ${hasItems ? "pt-0" : "pt-10 md:pt-14"}`}>
        <CartPageContent
          snapshot={snapshot}
          recommendations={recommendations}
          activePayment={activePayment}
        />
      </div>
    </div>
  );
}
