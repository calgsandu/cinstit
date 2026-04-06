import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ArrowLeft, CreditCard, ShoppingCart } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { ProductRecommendations, type HomeTopProduct } from "@/features/catalog";
import ActivePaymentBanner from "@/features/commerce/components/ActivePaymentBanner";
import type { CartSnapshot } from "@/features/commerce/server/cart";
import type { CheckoutActivePaymentSummary } from "@/features/commerce/server/checkout";
import CartClearButton from "@/features/commerce/components/CartClearButton";
import CartItemControls from "@/features/commerce/components/CartItemControls";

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
  const total = snapshot.subtotal;

  return (
    <MotionProvider>
      <>
        {hasItems ? (
          <>
            <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-[54rem] space-y-4">
                <p className="section-kicker text-cinstit-browndeschis/78">
                  Comandă în pregătire
                </p>
                <h1 className="font-anton text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.94] tracking-[0.01em] text-cinstit-brown">
                  Coșul Meu
                </h1>
                <p className="max-w-[56ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                  Verifică produsele selectate, ajustează cantitățile și continuă spre
                  finalizarea comenzii.
                </p>
              </div>

              <CartClearButton />
            </Reveal>

            {activePayment?.payUrl ? (
              <Reveal delay={0.04} className="mb-6">
                <ActivePaymentBanner activePayment={activePayment} />
              </Reveal>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
              <div className="space-y-4">
                {snapshot.items.map((item, index) => (
                  <Reveal
                    key={item.variantId}
                    delay={Math.min(index * 0.045, 0.24)}
                    className={`rounded-[1.75rem] border p-4 sm:p-5 ${!item.inStock ? "border-red-200/60 bg-red-50/40" : "border-cinstit-brown/8 bg-white/45"}`}
                  >
                    <Link href={`/product/${item.slug}`} className="grid gap-4 md:grid-cols-[8.5rem_minmax(0,1fr)] xl:grid-cols-[9.5rem_minmax(0,1fr)_10rem] xl:gap-5">
                      <div className="relative rounded-[1.35rem] bg-cinstit-secondary/75 p-3 sm:p-4">
                        {!item.inStock && (
                          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[1.35rem] bg-white/60">
                            <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-red-600">
                              Epuizat
                            </span>
                          </div>
                        )}
                        <div className="relative mx-auto h-28 w-28 sm:h-32 sm:w-32">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            className={`object-contain ${!item.inStock ? "opacity-50 grayscale" : ""}`}
                            sizes="(max-width: 640px) 112px, 128px"
                          />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3 xl:hidden">
                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 text-[1.1rem] font-bold leading-snug text-cinstit-brown sm:text-xl">
                              {item.title}
                            </h3>
                            {item.description ? (
                              <p className="mt-0.5 line-clamp-2 text-[0.78rem] leading-[1.45] text-cinstit-browndeschis/60 sm:text-[0.85rem]">
                                {item.description}
                              </p>
                            ) : null}
                            {!item.inStock && (
                              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-red-600">
                                <AlertTriangle size={14} />
                                Produsul nu mai este în stoc
                              </p>
                            )}
                            <p className="mt-2 text-2xl font-extrabold text-cinstit-brown sm:text-[2rem]">
                              {formatPrice(item.price)} LEI
                            </p>
                          </div>

                          <div className="rounded-[1.15rem] bg-cinstit-secondary/75 px-4 py-3 text-left sm:text-right">
                            <p className="mb-1 text-sm text-cinstit-browndeschis">Subtotal</p>
                            <p className="text-xl font-extrabold text-cinstit-brown sm:text-2xl">
                              {formatPrice(item.lineTotal)} LEI
                            </p>
                          </div>
                        </div>

                        <div className="hidden xl:block">
                          <h3 className="line-clamp-2 text-2xl font-bold leading-snug text-cinstit-brown">
                            {item.title}
                          </h3>
                          {item.description ? (
                            <p className="mt-1 line-clamp-2 text-[0.85rem] leading-[1.5] text-cinstit-browndeschis/60">
                              {item.description}
                            </p>
                          ) : null}
                          <p className="mt-2 text-[2rem] font-extrabold text-cinstit-brown">
                            {formatPrice(item.price)} LEI
                          </p>
                        </div>
                      </div>

                      <div className="hidden xl:flex xl:flex-col xl:items-end xl:justify-between">
                        <div className="rounded-[1.15rem] bg-cinstit-secondary/75 px-4 py-3 text-right">
                          <p className="mb-1 text-sm text-cinstit-browndeschis">Subtotal</p>
                          <p className="text-2xl font-extrabold text-cinstit-brown">
                            {formatPrice(item.lineTotal)} LEI
                          </p>
                        </div>
                      </div>
                    </Link>

                    <CartItemControls
                      variantId={item.variantId}
                      quantity={item.quantity}
                    />
                  </Reveal>
                ))}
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
                      <span className="font-bold text-cinstit-brown">{formatPrice(total)} LEI</span>
                    </div>

                    <div className="flex justify-between gap-3 text-base">
                      <span className="font-semibold text-cinstit-browndeschis">Livrare</span>
                      <span className="font-bold text-emerald-600">GRATUIT</span>
                    </div>

                    <div className="border-t border-cinstit-brown/8 pt-4">
                      <div className="flex justify-between gap-3">
                        <span className="text-lg font-bold text-cinstit-brown">Total</span>
                        <span className="text-2xl font-extrabold text-cinstit-brown">
                          {formatPrice(total)} LEI
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href="/checkout"
                    className="mt-6 inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2.5 rounded-full bg-cinstit-brown px-5 py-4 text-lg font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
                  >
                    <CreditCard className="h-5 w-5 shrink-0" />
                    Finalizează Comanda
                  </Link>

                  <Link
                    href="/#categorii"
                    className="mt-4 inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    Continuă cumpărăturile
                  </Link>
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
          <Reveal className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/45 px-6 py-16 text-center">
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
