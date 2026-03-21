import Image from "next/image";
import { ArrowRight, CreditCard, LockKeyhole, ShieldCheck, Truck } from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";
import CheckoutFormClient from "@/features/commerce/components/CheckoutFormClient";

const formatMoney = (value?: string | number | null, currency = "MDL") => {
  const numeric = Number(value ?? 0);
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
};

const formatShortDateTime = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("ro-RO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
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
            <section className="relative overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-[linear-gradient(140deg,rgba(255,255,255,0.86),rgba(248,244,225,0.94))] p-6 sm:p-8">
              <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-cinstit-main/16 blur-3xl" />

              <div className="relative">
                <p className="section-kicker text-cinstit-browndeschis/74">Checkout securizat</p>
                <h1 className="mt-2 font-anton text-[clamp(2.3rem,5vw,4.8rem)] leading-[0.94] text-cinstit-brown">
                  Finalizezi comanda în portalul de plată, nu introduci cardul la noi.
                </h1>
                <p className="mt-4 max-w-[58ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                  Cinstit inițiază plata, iar detaliile cardului sunt completate exclusiv în
                  portalul de plată securizat. Confirmarea reală a plății se face server-side.
                </p>
              </div>

              <div className="mt-8 grid gap-3 md:grid-cols-3 xl:gap-4">
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 px-4 py-4">
                  <ShieldCheck className="h-5 w-5 text-cinstit-brown" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Semnătură verificată</p>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                    Callback-ul MAIB este validat criptografic înainte de update în DB.
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 px-4 py-4">
                  <LockKeyhole className="h-5 w-5 text-cinstit-brown" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Date de card izolate</p>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                    Cardul nu trece prin frontend-ul sau backend-ul aplicației.
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 px-4 py-4">
                  <Truck className="h-5 w-5 text-cinstit-brown" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Stoc rezervat controlat</p>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                    Produsele sunt rezervate pe durata checkout-ului și se eliberează la eșec.
                  </p>
                </div>
              </div>
            </section>
          </Reveal>

          {data.activePayment?.payUrl ? (
            <Reveal delay={0.06}>
              <section className="rounded-[1.75rem] border border-amber-300/70 bg-[linear-gradient(135deg,rgba(254,186,23,0.14),rgba(255,255,255,0.95))] p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <p className="section-kicker text-cinstit-browndeschis/72">Sesiune activă</p>
                    <h2 className="text-2xl font-semibold text-cinstit-brown">
                      Ai deja o sesiune MAIB deschisă pentru această comandă.
                    </h2>
                    <p className="max-w-[54ch] text-sm leading-6 text-cinstit-browndeschis/84 sm:text-base">
                      Reia plata fără să creezi o comandă nouă. Dacă sesiunea expiră, coșul este
                      restaurat și poți încerca din nou.
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm text-cinstit-browndeschis/80">
                      <span className="rounded-full bg-white/80 px-3 py-1.5">
                        Comanda: {data.activePayment.orderPublicId ?? "în curs"}
                      </span>
                      {data.activePayment.expiresAt ? (
                        <span className="rounded-full bg-white/80 px-3 py-1.5">
                          Expiră: {formatShortDateTime(data.activePayment.expiresAt)}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <a
                    href={data.activePayment.payUrl}
                    className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-full bg-cinstit-brown px-6 py-3 text-base font-bold text-cinstit-secondary hover:bg-cinstit-browndeschis"
                  >
                    <span>Reia plata</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </section>
            </Reveal>
          ) : null}

          <Reveal delay={0.1}>
            <CheckoutFormClient data={data} />
          </Reveal>
        </div>

        <Reveal delay={0.12} className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-white/70">
            <div className="border-b border-cinstit-brown/8 px-5 py-5">
              <p className="section-kicker text-cinstit-browndeschis/72">Sumar comandă</p>
              <h2 className="mt-2 text-2xl font-semibold text-cinstit-brown">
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
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-contain p-2"
                        sizes="64px"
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
                  Poți continua direct către MAIB din cardul de mai sus.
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
              Protecție operațională
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-cinstit-secondary/88">
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Redirect-ul nu marchează comanda plătită fără confirmarea server-to-server.</span>
              </li>
              <li className="flex gap-3">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Evenimentele duplicate sunt procesate idempotent, fără facturi sau stoc dublat.</span>
              </li>
              <li className="flex gap-3">
                <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Secretele MAIB rămân strict în backend și nu ajung în UI sau loguri.</span>
              </li>
            </ul>
          </section>
        </Reveal>
      </div>
    </MotionProvider>
  );
}
