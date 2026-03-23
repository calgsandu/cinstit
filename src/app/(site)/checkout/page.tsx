import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import CheckoutPageContent from "@/features/commerce/components/CheckoutPageContent";
import { getCheckoutPageData } from "@/features/commerce/server";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getEffectiveUserId } from "@/lib/server/user-context";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Finalizare comandă | Cinstit",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [checkoutOwnerId, authUserId] = await Promise.all([
    getEffectiveUserId(),
    getAuthenticatedUserId(),
  ]);
  const data = await getCheckoutPageData(checkoutOwnerId, authUserId);

  if (data.cart.items.length === 0 && !data.activePayment?.payUrl) {
    redirect("/cart");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[5%] top-[16rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[7%] top-[22rem] h-5 w-18 rounded-full bg-cinstit-red/18" />
      <div className="pattern-confetti pointer-events-none absolute left-[8%] bottom-[16rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute right-[10%] bottom-[12rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <section className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-8 sm:py-10 md:py-12">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasă
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <Link href="/cart" className="transition-colors hover:text-cinstit-brown">
              Coș
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Checkout</span>
          </nav>
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        <CheckoutPageContent data={data} />
      </section>
    </main>
  );
}
