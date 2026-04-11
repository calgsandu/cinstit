import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CheckoutResultView } from "@/features/commerce";
import { getCheckoutResultData } from "@/features/commerce/server";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rezultat comandă | Cinstit",
  robots: { index: false, follow: false },
};

type CheckoutResultPageProps = {
  searchParams: Promise<{
    payId?: string;
    orderId?: string;
    paymentId?: string;
    state?: string;
    token?: string;
  }>;
};

export default async function CheckoutResultPage({
  searchParams,
}: CheckoutResultPageProps) {
  const params = await searchParams;
  const viewerId = await getExistingEffectiveUserId();
  const data = await getCheckoutResultData({
    payId: params.payId,
    orderId: params.orderId,
    paymentId: params.paymentId,
    accessToken: params.token,
    viewerId,
    stateHint: params.state,
  });

  return (
    <main className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[5%] top-[14rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[9%] top-[18rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute right-[8%] bottom-[16rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute left-[10%] bottom-[12rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <section className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-8 sm:py-9 md:py-10">
          <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasă
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <Link href="/checkout" className="transition-colors hover:text-cinstit-brown">
              Checkout
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">Rezultat</span>
          </nav>
        </div>
      </section>

      <section className="site-container pb-10 pt-4 md:pb-14 md:pt-5">
        <CheckoutResultView data={data} stateHint={params.state} />
      </section>
    </main>
  );
}
