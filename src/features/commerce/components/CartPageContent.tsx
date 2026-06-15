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
            <Reveal className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
              <p className="section-kicker text-cinstit-browndeschis/78">
                Produse în coș
              </p>
              <CartClearButton />
            </Reveal>

            {activePayment?.payUrl ? (
              <Reveal delay={0.04} className="mb-6">
                <ActivePaymentBanner activePayment={activePayment} />
              </Reveal>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
              <div className="space-y-4">
                {snapshot.items.map((item, index) => {
                  const isFreeRewardItem =
                    appliedReward?.rewardType === "produs" &&
                    (appliedReward.rewardVariantIds?.includes(item.variantId) ??
                      false);

                  return (
                    <Reveal
                      key={item.variantId}
                      delay={Math.min(index * 0.045, 0.24)}
                      className={`relative rounded-[1.75rem] border p-4 sm:p-5 ${!item.inStock ? "border-red-200/60 bg-red-50/40" : "border-cinstit-brown/8 bg-white/45"}`}
                    >
                      <Link
                        href={`/product/${item.slug}`}
                        aria-label={`Vezi produsul ${item.title}`}
                        className="absolute inset-0 z-0 rounded-[1.75rem]"
                      />

                      <div className="pointer-events-none relative z-10 grid gap-4 md:grid-cols-[9rem_minmax(0,1fr)] md:items-center xl:grid-cols-[10rem_minmax(0,1fr)] xl:gap-6">
                        <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-[1.25rem] border border-cinstit-brown/8 bg-white p-4 sm:h-60 md:h-auto md:aspect-square md:rounded-[1.35rem]">
                          {!item.inStock && (
                            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[1.35rem] bg-white/60">
                              <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-red-600">
                                Epuizat
                              </span>
                            </div>
                          )}
                          <div className="relative aspect-square w-52 max-w-full sm:w-56 md:h-full md:w-full">
                            <Image
                              src={getCloudinaryPresetImageUrl(item.image, "cartThumb")}
                              alt={item.title}
                              fill
                              className={`object-contain ${!item.inStock ? "opacity-50 grayscale" : ""}`}
                              sizes="(max-width: 640px) 208px, (max-width: 768px) 224px, 160px"
                              unoptimized={
                                getCloudinaryPresetImageUrl(item.image, "cartThumb") !== item.image
                              }
                            />
                          </div>
                        </div>

                        <div className="min-w-0">
                          <h3 className="line-clamp-2 text-[1.35rem] font-bold leading-snug text-cinstit-brown sm:text-2xl">
                            {item.title}
                          </h3>
                          {item.description ? (
                            <p className="mt-2 line-clamp-2 text-[0.85rem] leading-[1.55] text-cinstit-browndeschis/65 sm:text-[0.95rem]">
                              {item.description}
                            </p>
                          ) : null}
                          {isFreeRewardItem ? (
                            <p className="mt-3 inline-flex flex-wrap items-center gap-x-2 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                              <span>Cadou gratuit</span>
                              <span className="font-mono">Cod: {appliedReward.code}</span>
                            </p>
                          ) : null}
                          {!item.inStock && (
                            <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-red-600">
                              <AlertTriangle size={14} />
                              Produsul nu mai este în stoc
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
                      </div>
                    </Reveal>
                  );
                })}
              </div>

              <Reveal delay={0.12}>
                <div className="sticky top-24 rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 p-5 sm:p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-browndeschis/72">
                    Sumar
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-cinstit-brown">
                    Sumar Comandă
                  </h2>

                  <div className="mt-6 space-y-4">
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
                      <span className="font-bold text-emerald-600">GRATUIT</span>
                    </div>

                    <div className="border-t border-cinstit-brown/8 pt-4">
                      <div className="flex justify-between gap-3">
                        <span className="text-lg font-bold text-cinstit-brown">Total</span>
                        <span
                          className={`text-2xl font-extrabold ${appliedReward?.isFreeOrder ? "text-emerald-700" : "text-cinstit-brown"}`}
                        >
                          {appliedReward?.isFreeOrder ? "GRATUIT" : `${formatPrice(total)} LEI`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-3">
                    <Link
                      href="/checkout"
                      className="inline-flex min-h-[3.5rem] min-w-0 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-cinstit-main px-4 py-4 text-base font-bold text-cinstit-brown transition hover:bg-cinstit-highlight sm:gap-2.5 sm:px-5 sm:text-lg"
                    >
                      Finalizează Comanda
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
