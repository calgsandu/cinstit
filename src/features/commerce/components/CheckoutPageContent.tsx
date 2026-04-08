import Image from "next/image";
import { CreditCard, LockKeyhole, ShieldCheck, Truck } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";
import CheckoutFormClient from "@/features/commerce/components/CheckoutFormClient";
import ActivePaymentBanner from "@/features/commerce/components/ActivePaymentBanner";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";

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
  const displayTotal = data.cart.items.length
    ? data.cart.subtotal
    : Number(data.activePayment?.total ?? 0);
  const displayCurrency = data.activePayment?.currency ?? "MDL";

  return (
    <MotionProvider>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
        <div className="space-y-6">
          <Reveal>
            <section className="relative overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-white p-6 sm:p-8">
              <div className="relative">
                <p className="section-kicker text-cinstit-browndeschis/74">Checkout securizat</p>
                <h1 className="mt-2 font-anton text-[clamp(2.3rem,5vw,4.8rem)] leading-[0.94] text-cinstit-brown">
                  Plata se face pe portalul securizat al băncii.
                </h1>
                <p className="mt-4 max-w-[58ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                  Cardul tău nu trece prin aplicația noastră. Plata este confirmată direct de bancă.
                </p>
              </div>

              <div className="mt-8 grid gap-3 md:grid-cols-3 xl:gap-4">
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white px-4 py-4">
                  <ShieldCheck className="h-5 w-5 text-cinstit-brown" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Plată securizată</p>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                    Plata ta este protejată și verificată de bancă.
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white px-4 py-4">
                  <LockKeyhole className="h-5 w-5 text-cinstit-brown" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Cardul tău este în siguranță</p>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                    Noi nu avem acces la detaliile cardului tău.
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white px-4 py-4">
                  <Truck className="h-5 w-5 text-cinstit-brown" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Produsele sunt rezervate</p>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                    Produsele rămân pentru tine în timpul plății.
                  </p>
                </div>
              </div>
            </section>
          </Reveal>

          {data.activePayment?.payUrl ? (
            <Reveal delay={0.06}>
              <ActivePaymentBanner activePayment={data.activePayment} />
            </Reveal>
          ) : null}

          <Reveal delay={0.1}>
            <CheckoutFormClient data={data} />
          </Reveal>
        </div>

        <Reveal delay={0.12} className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-white/70">
            <div className="border-b border-cinstit-brown/8 px-5 py-5">
              <h2 className="text-2xl font-semibold text-cinstit-brown">
                Ce trimiți la plată
              </h2>
            </div>

            <div className="space-y-4 px-5 py-5">
              {data.cart.items.length > 0 ? (
                data.cart.items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex items-center gap-3 rounded-[1.25rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-3"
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
                        {item.quantity} x {formatMoney(item.price)}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-cinstit-brown">
                      {formatMoney(item.lineTotal)}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/80">
                  Coșul local este gol deoarece sesiunea activă a fost deja pregătită pentru plată.
                  Poți continua direct la portalul de plată din secțiunea de mai sus.
                </div>
              )}

              <div className="space-y-3 rounded-[1.4rem] border border-cinstit-brown/8 bg-white/85 p-4">
                <div className="flex items-center justify-between text-sm text-cinstit-browndeschis/82">
                  <span>Produse</span>
                  <span>{formatMoney(displayTotal, displayCurrency)}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-cinstit-browndeschis/82">
                  <span>Livrare</span>
                  <span className="font-semibold text-emerald-700">Gratuit</span>
                </div>
                <div className="border-t border-cinstit-brown/8 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-cinstit-brown">Total</span>
                    <span className="text-2xl font-extrabold text-cinstit-brown">
                      {formatMoney(displayTotal, displayCurrency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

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
    </MotionProvider>
  );
}
