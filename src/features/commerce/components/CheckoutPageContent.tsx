"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { CreditCard, LockKeyhole, ShieldCheck } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { setCartSelectedRewardAction } from "@/features/commerce/actions/cart";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";
import CheckoutFormClient from "@/features/commerce/components/CheckoutFormClient";
import ActivePaymentBanner from "@/features/commerce/components/ActivePaymentBanner";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";
import { buildCheckoutRewardSummary } from "@/lib/payments/checkout-payment-method";

const formatMoney = (value?: string | number | null, currency = "MDL") => {
  const numeric = Number(value ?? 0);
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
};

type CheckoutPageContentProps = {
  data: CheckoutPageData;
};

export default function CheckoutPageContent({ data }: CheckoutPageContentProps) {
  const initialPromoCode = data.cart.appliedReward?.code ?? "";
  const [promoCode, setPromoCode] = useState(initialPromoCode);
  const persistedPromoCode = useRef(initialPromoCode);
  const [, startRewardTransition] = useTransition();
  const persistPromoCode = (value: string) => {
    const normalizedCode = value.trim().toUpperCase();
    startRewardTransition(async () => {
      try {
        const snapshot = await setCartSelectedRewardAction(normalizedCode || null);
        persistedPromoCode.current = snapshot.appliedReward?.code ?? "";
        setPromoCode(persistedPromoCode.current);
      } catch {
        setPromoCode(persistedPromoCode.current);
      }
    });
  };
  const selectedReward = data.gameRewards.find(
    (reward) => reward.cod === promoCode.trim().toUpperCase(),
  );
  const displaySubtotal = data.cart.items.length
    ? data.cart.subtotal
    : Number(data.activePayment?.total ?? 0);
  const displayCurrency = data.activePayment?.currency ?? "MDL";
  const rewardSummary = buildCheckoutRewardSummary({
    subtotal: displaySubtotal,
    discountValue: selectedReward?.discountValue,
  });

  return (
    <MotionProvider>
      <div className="grid gap-1.5 sm:gap-2 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
        <div className="order-2 space-y-6 xl:order-1">
          {data.activePayment?.payUrl ? (
            <Reveal delay={0.06}>
              <ActivePaymentBanner activePayment={data.activePayment} />
            </Reveal>
          ) : null}

          <Reveal delay={0.1}>
            <CheckoutFormClient
              data={data}
              promoCode={promoCode}
              onPromoCodeChange={setPromoCode}
              onPromoCodeCommit={persistPromoCode}
            />
          </Reveal>

          <Reveal delay={0.14} className="xl:hidden">
            <section className="rounded-[1.75rem] border border-cinstit-brown/8 bg-[linear-gradient(150deg,rgba(78,31,0,0.94),rgba(116,81,45,0.96))] p-5 text-cinstit-secondary">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-secondary/70">
                Plata ta este în siguranță
              </p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-cinstit-secondary/88">
                <li className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Comanda este confirmată doar după verificarea plății de către bancă.</span>
                </li>
                <li className="flex gap-3">
                  <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Nu vei fi niciodată taxat de două ori pentru aceeași comandă.</span>
                </li>
                <li className="flex gap-3">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Datele cardului tău sunt procesate direct de bancă și nu ajung pe serverele noastre.</span>
                </li>
              </ul>
            </section>
          </Reveal>
        </div>

        <Reveal delay={0.12} className="order-1 space-y-5 xl:order-2 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-white/70">
            <div className="border-b border-cinstit-brown/8 px-5 py-5">
              <h2 className="text-2xl font-semibold text-cinstit-brown">
                Ce trimiți la plată
              </h2>
            </div>

            <div className="space-y-4 px-5 py-5">
              {data.cart.items.length > 0 ? (
                data.cart.items.map((item) => {
                  const isFreeRewardItem =
                    selectedReward?.rewardType === "produs" &&
                    (selectedReward.rewardVariantIds?.includes(item.variantId) ??
                      false);
                  const rewardLineDiscount = isFreeRewardItem
                    ? Math.min(selectedReward?.discountValue ?? 0, item.lineTotal)
                    : 0;
                  const finalLineTotal = item.lineTotal - rewardLineDiscount;

                  return (
                    <Link
                      key={item.variantId}
                      href={`/product/${item.slug}`}
                      className="flex items-center gap-3 rounded-[1.25rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-3 transition-colors hover:bg-cinstit-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
                    >
                      <div className="relative h-16 w-16 overflow-hidden rounded-[1rem] bg-white/90">
                        <Image
                          src={getCloudinaryPresetImageUrl(item.image, "cartThumb")}
                          alt={item.title}
                          fill
                          className="object-contain p-2"
                          sizes="64px"
                          unoptimized={
                            getCloudinaryPresetImageUrl(item.image, "cartThumb") !== item.image
                          }
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-semibold text-cinstit-brown">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-cinstit-browndeschis/75">
                          {item.quantity} x{" "}
                          <span className={isFreeRewardItem ? "line-through" : undefined}>
                            {formatMoney(item.price)}
                          </span>
                          {isFreeRewardItem ? (
                            <span className="ml-2 font-bold text-emerald-700">
                              1 gratuit
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <p className="text-right text-sm font-bold text-cinstit-brown">
                        {isFreeRewardItem ? (
                          <>
                            <span className="block text-xs font-medium text-cinstit-browndeschis/60 line-through">
                              {formatMoney(item.lineTotal)}
                            </span>
                            <span className="text-emerald-700">
                              {finalLineTotal <= 0
                                ? "Gratuit"
                                : formatMoney(finalLineTotal)}
                            </span>
                          </>
                        ) : (
                          formatMoney(item.lineTotal)
                        )}
                      </p>
                    </Link>
                  );
                })
              ) : (
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/80">
                  Coșul local este gol deoarece sesiunea activă a fost deja pregătită pentru plată.
                  Poți continua direct la portalul de plată din secțiunea de mai sus.
                </div>
              )}

              <div className="space-y-3 rounded-[1.4rem] border border-cinstit-brown/8 bg-white/85 p-4">
                <div className="flex items-center justify-between text-sm text-cinstit-browndeschis/82">
                  <span>Produse</span>
                  <span>{formatMoney(rewardSummary.subtotal, displayCurrency)}</span>
                </div>
                {rewardSummary.discountValue > 0 ? (
                  <div className="flex items-start justify-between gap-3 text-sm text-emerald-700">
                    <span className="font-semibold">
                      Premiu: {selectedReward?.label ?? "Reducere"}
                    </span>
                    <span className="shrink-0 font-bold">
                      -{formatMoney(rewardSummary.discountValue, displayCurrency)}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between text-sm text-cinstit-browndeschis/82">
                  <span>Livrare</span>
                  <span className="font-semibold text-emerald-700">Gratuit</span>
                </div>
                <div className="border-t border-cinstit-brown/8 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-cinstit-brown">Total</span>
                    <span
                      className={`text-2xl font-extrabold ${
                        rewardSummary.isFreeOrder ? "text-emerald-700" : "text-cinstit-brown"
                      }`}
                    >
                      {rewardSummary.isFreeOrder
                        ? "Gratuit"
                        : formatMoney(rewardSummary.finalTotal, displayCurrency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="hidden rounded-[1.75rem] border border-cinstit-brown/8 bg-[linear-gradient(150deg,rgba(78,31,0,0.94),rgba(116,81,45,0.96))] p-5 text-cinstit-secondary xl:block">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-secondary/70">
              Plata ta este în siguranță
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-cinstit-secondary/88">
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Comanda este confirmată doar după verificarea plății de către bancă.</span>
              </li>
              <li className="flex gap-3">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Nu vei fi niciodată taxat de două ori pentru aceeași comandă.</span>
              </li>
              <li className="flex gap-3">
                <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Datele cardului tău sunt procesate direct de bancă și nu ajung pe serverele noastre.</span>
              </li>
            </ul>
          </section>
        </Reveal>
      </div>
    </MotionProvider>
  );
}
