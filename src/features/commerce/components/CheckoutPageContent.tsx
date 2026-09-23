"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { setCartSelectedRewardAction } from "@/features/commerce/actions/cart";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";
import CheckoutFormClient from "@/features/commerce/components/CheckoutFormClient";
import ActivePaymentBanner from "@/features/commerce/components/ActivePaymentBanner";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";
import { buildCheckoutRewardSummary } from "@/lib/payments/checkout-payment-method";
import { formatLei } from "@/features/commerce/components/form-fields";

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
  const rewardSummary = buildCheckoutRewardSummary({
    subtotal: displaySubtotal,
    discountValue: selectedReward?.discountValue,
  });

  return (
    <MotionProvider>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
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
              totalLabel={
                rewardSummary.isFreeOrder ? "Gratuit" : formatLei(rewardSummary.finalTotal)
              }
            />
          </Reveal>

        </div>

        <Reveal delay={0.12} className="order-1 space-y-5 xl:order-2 xl:sticky xl:top-32 xl:self-start">
          <section className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/55 p-4 sm:p-6">
            <h2 className="text-2xl font-semibold text-cinstit-brown">Comanda ta</h2>

            {data.cart.items.length > 0 ? (
              <ul className="mt-3 divide-y divide-cinstit-brown/8">
                {data.cart.items.map((item) => {
                  const isFreeRewardItem =
                    selectedReward?.rewardType === "produs" &&
                    (selectedReward.rewardVariantIds?.includes(item.variantId) ??
                      false);
                  const rewardLineDiscount = isFreeRewardItem
                    ? Math.min(selectedReward?.discountValue ?? 0, item.lineTotal)
                    : 0;
                  const finalLineTotal = item.lineTotal - rewardLineDiscount;
                  const thumb = getCloudinaryPresetImageUrl(item.image, "cartThumb");

                  return (
                    <li key={item.variantId}>
                      <Link
                        href={`/product/${item.slug}`}
                        className="flex items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[1rem] border border-cinstit-brown/8 bg-white">
                          <Image
                            src={thumb}
                            alt={item.title}
                            fill
                            className="object-contain p-1.5"
                            sizes="56px"
                            unoptimized={thumb !== item.image}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug text-cinstit-brown">
                            {item.title}
                          </p>
                          <div className="mt-1 flex items-baseline justify-between gap-3 text-sm">
                            <span className="text-cinstit-browndeschis">
                              {item.quantity > 1 ? `${item.quantity} × ${formatLei(item.price)}` : null}
                              {isFreeRewardItem ? (
                                <span className="font-bold text-emerald-700">
                                  {item.quantity > 1 ? ", " : ""}1 gratuit
                                </span>
                              ) : null}
                            </span>
                            <span className="shrink-0 font-bold text-cinstit-brown tabular-nums">
                              {isFreeRewardItem ? (
                                <span className="text-emerald-700">
                                  {finalLineTotal <= 0 ? "Gratuit" : formatLei(finalLineTotal)}
                                </span>
                              ) : (
                                formatLei(item.lineTotal)
                              )}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-6 text-cinstit-browndeschis">
                Plata pentru această comandă e deja pregătită. Continuă din mesajul de mai sus.
              </p>
            )}

            <dl className="mt-3 space-y-2 border-t border-cinstit-brown/8 pt-4 text-sm">
              <div className="flex justify-between gap-3 text-cinstit-browndeschis">
                <dt>Produse</dt>
                <dd className="tabular-nums">{formatLei(rewardSummary.subtotal)}</dd>
              </div>
              {rewardSummary.discountValue > 0 ? (
                <div className="flex justify-between gap-3 text-emerald-700">
                  <dt className="font-semibold">{selectedReward?.label ?? "Reducere"}</dt>
                  <dd className="shrink-0 font-bold tabular-nums">
                    -{formatLei(rewardSummary.discountValue)}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3 text-cinstit-browndeschis">
                <dt>Livrare</dt>
                <dd className="font-semibold text-emerald-700">Gratuit</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 pt-2">
                <dt className="text-base font-bold text-cinstit-brown">Total</dt>
                <dd
                  className={`text-2xl font-extrabold tabular-nums ${
                    rewardSummary.isFreeOrder ? "text-emerald-700" : "text-cinstit-brown"
                  }`}
                >
                  {rewardSummary.isFreeOrder ? "Gratuit" : formatLei(rewardSummary.finalTotal)}
                </dd>
              </div>
            </dl>
          </section>
        </Reveal>
      </div>
    </MotionProvider>
  );
}
