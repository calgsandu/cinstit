import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ArrowRight, ShoppingCart } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { ProductRecommendations, type HomeTopProduct } from "@/features/catalog";
import ActivePaymentBanner from "@/features/commerce/components/ActivePaymentBanner";
import type { CartSnapshot } from "@/features/commerce/server/cart";
import type { CheckoutActivePaymentSummary } from "@/features/commerce/server/checkout";
import CartClearButton from "@/features/commerce/components/CartClearButton";
import CartItemControls from "@/features/commerce/components/CartItemControls";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";

const formatPrice = (price: number) => {
  return price.toLocaleString("ro-RO").replace(/,/g, " ");
};

type CartPageContentProps = {
  snapshot: CartSnapshot;
  recommendations?: HomeTopProduct[];
  activePayment?: CheckoutActivePaymentSummary | null;
};

export default function CartPageContent({
  snapshot,
  recommendations = [],
  activePayment = null,
}: CartPageContentProps) {
  const hasItems = snapshot.items.length > 0;
  const appliedReward = snapshot.appliedReward;
  const total = appliedReward?.finalTotal ?? snapshot.subtotal;

  return (
    <MotionProvider>
      <>
        {hasItems ? (
          <>
            {activePayment?.payUrl ? (
              <Reveal delay={0.04} className="mb-6">
                <ActivePaymentBanner activePayment={activePayment} />
              </Reveal>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
              <div>
                <ul className="divide-y divide-cinstit-brown/8 rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-4 sm:px-5">
                  {snapshot.items.map((item) => {
                    const isFreeRewardItem =
                      appliedReward?.rewardType === "produs" &&
                      (appliedReward.rewardVariantIds?.includes(item.variantId) ??
                        false);
                    const thumb = getCloudinaryPresetImageUrl(item.image, "cartThumb");

                    return (
                      <li
                        key={item.variantId}
                        className="relative grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-5 sm:py-5"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          aria-label={`Vezi produsul ${item.title}`}
                          className="absolute inset-0 z-0"
                        />

                        <div className="pointer-events-none relative z-10 aspect-square overflow-hidden rounded-[1rem] border border-cinstit-brown/8 bg-white">
                          <Image
                            src={thumb}
                            alt={item.title}
                            fill
                            className={`object-contain p-1.5 sm:p-2.5 ${!item.inStock ? "opacity-50 grayscale" : ""}`}
                            sizes="(max-width: 640px) 72px, 112px"
                            unoptimized={thumb !== item.image}
                          />
                        </div>

                        <div className="pointer-events-none relative z-10 min-w-0">
                          <h3 className="line-clamp-2 text-[0.95rem] font-bold leading-snug text-cinstit-brown sm:text-lg">
                            {item.title}
                          </h3>
                          {item.description ? (
                            <p className="mt-1 hidden line-clamp-2 text-[0.9rem] leading-[1.5] text-cinstit-browndeschis/75 md:block">
                              {item.description}
                            </p>
                          ) : null}
                          {isFreeRewardItem ? (
                            <p className="mt-2 inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                              Cadou, cod {appliedReward.code}
                            </p>
                          ) : null}
                          {!item.inStock && (
                            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-red-600">
                              <AlertTriangle size={14} />
                              Nu mai este în stoc
                            </p>
                          )}

                          <CartItemControls
                            variantId={item.variantId}
                            quantity={item.quantity}
                            unitPrice={item.price}
                            rewardDiscount={
                              isFreeRewardItem ? appliedReward.discountValue : 0
                            }
                            controlsClassName="pointer-events-auto relative z-20"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex justify-end">
                  <CartClearButton />
                </div>
              </div>

              <Reveal delay={0.12}>
                <div className="sticky top-32 rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 p-5 sm:p-6">
                  <h2 className="text-xl font-semibold text-cinstit-brown sm:text-2xl">
                    Sumar comandă
                  </h2>

                  <div className="mt-5 space-y-4">
                    <div className="flex justify-between gap-3 text-base">
                      <span className="font-semibold text-cinstit-browndeschis">
                        {snapshot.totalQuantity === 1 ? "Produs" : "Produse"} ({snapshot.totalQuantity})
                      </span>
                      <span className="font-bold text-cinstit-brown">
                        {formatPrice(snapshot.subtotal)} LEI
                      </span>
                    </div>

                    {appliedReward ? (
                      <div className="rounded-[1.1rem] border border-emerald-200 bg-emerald-50/80 px-3 py-3 text-sm text-emerald-800">
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-semibold">
                            Premiu: {appliedReward.label}
                            <span className="mt-1 block font-mono text-xs">
                              Cod: {appliedReward.code}
                            </span>
                          </span>
                          <span className="shrink-0 font-bold">
                            -{formatPrice(appliedReward.discountValue)} LEI
                          </span>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex justify-between gap-3 text-base">
                      <span className="font-semibold text-cinstit-browndeschis">Livrare</span>
                      <span className="font-bold text-emerald-700">Gratuit</span>
                    </div>

                    <div className="border-t border-cinstit-brown/8 pt-4">
                      <div className="flex justify-between gap-3">
                        <span className="text-lg font-bold text-cinstit-brown">Total</span>
                        <span
                          className={`text-2xl font-extrabold ${appliedReward?.isFreeOrder ? "text-emerald-700" : "text-cinstit-brown"}`}
                        >
                          {appliedReward?.isFreeOrder ? "Gratuit" : `${formatPrice(total)} LEI`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-3">
                    <Link
                      href="/checkout"
                      className="inline-flex min-h-[3.5rem] min-w-0 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-cinstit-main px-4 py-4 text-base font-bold text-cinstit-brown transition hover:bg-cinstit-highlight sm:gap-2.5 sm:px-5 sm:text-lg"
                    >
                      Finalizează comanda
                      <ArrowRight className="h-5 w-5 shrink-0" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>

            {recommendations.length > 0 ? (
              <div className="mt-12">
                <ProductRecommendations products={recommendations} />
              </div>
            ) : null}
          </>
        ) : (
          <Reveal className="px-6 py-16 text-center">
            <ShoppingCart className="mx-auto mb-6 h-20 w-20 text-cinstit-browndeschis/75" />
            <p className="mb-4 text-3xl font-bold text-cinstit-brown">
              Coșul tău este gol
            </p>
            <p className="mb-8 text-lg text-cinstit-browndeschis">
              Adaugă produse în coș pentru a continua spre checkout.
            </p>
            <Link
              href="/#categorii"
              className="inline-flex min-h-[3.5rem] items-center rounded-full bg-cinstit-brown px-8 py-4 text-lg font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
            >
              Explorează produsele
            </Link>
          </Reveal>
        )}
      </>
    </MotionProvider>
  );
}
