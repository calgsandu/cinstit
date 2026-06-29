import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Clock3,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import type { CheckoutResultData } from "@/features/commerce/server/checkout";
import CheckoutResultStatusClient from "@/features/commerce/components/CheckoutResultStatusClient";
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

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("ro-RO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const isPendingStatus = (status?: string | null) =>
  status === "initiata" ||
  status === "in_asteptare" ||
  status === "procesare" ||
  status === "autorizata";

const resolveMeta = (status?: string | null) => {
  switch (status) {
    case "reusita":
      return {
        icon: BadgeCheck,
        title: "Plata a fost confirmată",
        copy:
          "Plata a fost confirmată, iar comanda ta este procesată în siguranță.",
        boxClass: "border-emerald-300 bg-emerald-50/80 text-emerald-900",
      };
    case "esuat":
    case "expirata":
      return {
        icon: XCircle,
        title: "Plata nu a fost finalizată",
        copy:
          "Rezervarea a fost eliberată și coșul poate fi refăcut sau reluat pentru o nouă încercare.",
        boxClass: "border-rose-300 bg-rose-50/80 text-rose-900",
      };
    case "suspecta":
      return {
        icon: AlertTriangle,
        title: "Plata are nevoie de o verificare suplimentară",
        copy:
          "Am pus temporar comanda în verificare, iar echipa noastră va confirma situația cât mai curând.",
        boxClass: "border-amber-300 bg-amber-50/80 text-amber-950",
      };
    default:
      return {
        icon: Clock3,
        title: "Verificăm în continuare plata",
        copy:
          "Dacă plata este încă în procesare, această pagină se actualizează automat în câteva momente.",
        boxClass: "border-sky-300 bg-sky-50/80 text-sky-950",
      };
  }
};

const failedRedirectMeta = {
  icon: XCircle,
  title: "Plata nu a fost finalizată",
  copy:
    "Încercarea de plată nu a fost finalizată. Dacă procesarea este încă în curs, statusul se va actualiza automat.",
  boxClass: "border-rose-300 bg-rose-50/80 text-rose-900",
};

type CheckoutResultViewProps = {
  data: CheckoutResultData;
  stateHint?: string | null;
};

export default function CheckoutResultView({
  data,
  stateHint,
}: CheckoutResultViewProps) {
  if (!data) {
    return (
      <MotionProvider>
        <Reveal className="rounded-[2rem] border border-cinstit-brown/8 bg-white/70 p-8 text-center sm:p-10">
          <AlertTriangle className="mx-auto h-14 w-14 text-cinstit-brown/75" />
          <h1 className="mt-5 text-3xl font-semibold text-cinstit-brown">
            Nu am găsit încă rezultatul acestei plăți
          </h1>
          <p className="mx-auto mt-4 max-w-[48ch] text-base leading-7 text-cinstit-browndeschis/84">
            Dacă ai fost redirecționat chiar acum din checkout, mai așteaptă câteva secunde și
            reîncarcă pagina.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/cart"
              className="inline-flex min-h-[3.4rem] items-center justify-center rounded-full bg-cinstit-brown px-6 py-3 text-base font-bold text-cinstit-secondary hover:bg-cinstit-browndeschis"
            >
              Înapoi în coș
            </Link>
            <CheckoutResultStatusClient
              refreshLabel="Reîncarcă"
              className="inline-flex min-h-[3.4rem] items-center justify-center rounded-full border border-cinstit-brown/12 bg-white px-6 py-3 text-base font-semibold text-cinstit-brown hover:bg-cinstit-secondary"
            />
          </div>
        </Reveal>
      </MotionProvider>
    );
  }

  const paymentStatus = data.paymentStatus ?? null;
  const isCashOnDelivery = data.paymentMethod === "cash_on_delivery";
  const isFreeOrder = isCashOnDelivery && Number(data.total ?? 0) <= 0;
  const isFailedRedirect =
    !isCashOnDelivery &&
    stateHint === "failed" &&
    isPendingStatus(paymentStatus);
  const meta = isFreeOrder
    ? {
        icon: BadgeCheck,
        title: "Comanda gratuită a fost înregistrată",
        copy: "Premiul a acoperit integral comanda. Nu ai nimic de achitat, iar livrarea poate intra în procesare.",
        boxClass: "border-emerald-300 bg-emerald-50/80 text-emerald-900",
      }
    : isCashOnDelivery
    ? {
        icon: Clock3,
        title: "Comanda a fost înregistrată",
        copy: "Ai ales plata la livrare. Comanda a fost salvată și va fi achitată când ajunge la tine.",
        boxClass: "border-amber-300 bg-amber-50/80 text-amber-950",
      }
    : isFailedRedirect
      ? failedRedirectMeta
    : resolveMeta(paymentStatus);
  const showSuccessRedirectNotice =
    !isCashOnDelivery && stateHint === "success" && paymentStatus !== "reusita";
  const showFailedRedirectNotice = isFailedRedirect;
  const shouldAutoRefresh =
    Boolean(data.providerPayId) && isPendingStatus(paymentStatus);
  const StatusIcon = meta.icon;

  return (
    <MotionProvider>
      <div className="space-y-6">
        <CheckoutResultStatusClient autoRefresh={shouldAutoRefresh} />

        <Reveal>
          <section className={`rounded-[2rem] border p-5 sm:p-8 ${meta.boxClass}`}>
            <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-3 sm:flex sm:items-start sm:gap-4">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.1rem] bg-white/75 sm:h-14 sm:w-14 sm:rounded-[1.25rem]">
                  <StatusIcon className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
                <div className="min-w-0">
                  <p className="section-kicker text-current/70">Rezultat comandă</p>
                  <h1 className="mt-1 max-w-[12ch] text-[clamp(2.15rem,8.8vw,3.05rem)] font-semibold leading-[0.96] sm:max-w-none">
                    {meta.title}
                  </h1>
                  <p className="mt-2 max-w-[26ch] text-[13px] leading-5 text-current/78 sm:mt-3 sm:max-w-[56ch] sm:text-base sm:leading-7">
                    {meta.copy}
                  </p>
                </div>
              </div>

              <div className="hidden rounded-[1.2rem] bg-white/75 px-4 py-3 text-[13px] leading-6 text-current/82 sm:text-sm lg:block lg:min-w-[25rem]">
                <p className="break-words">Comanda: {data.orderPublicId ?? "-"}</p>
                <p>Status plată: {data.paymentStatus ?? "-"}</p>
              </div>
            </div>

            <div className="mt-3 rounded-[1.2rem] bg-white/75 px-4 py-3 text-[13px] leading-6 text-current/82 sm:hidden">
              <p className="break-words">Comanda: {data.orderPublicId ?? "-"}</p>
              <p>Status plată: {data.paymentStatus ?? "-"}</p>
            </div>
          </section>
        </Reveal>

        {showSuccessRedirectNotice ? (
          <Reveal delay={0.06}>
            <section className="rounded-[1.5rem] border border-amber-300 bg-amber-50/80 px-5 py-4 text-sm leading-6 text-amber-950">
              Plata a fost trimisă, dar confirmarea finală nu a ajuns încă. Pagina se va actualiza
              automat imediat ce comanda este confirmată ca plătită.
            </section>
          </Reveal>
        ) : null}

        {showFailedRedirectNotice ? (
          <Reveal delay={0.06}>
            <section className="rounded-[1.5rem] border border-rose-300 bg-rose-50/80 px-5 py-4 text-sm leading-6 text-rose-950">
              Plata nu a fost confirmată. Poți reveni în coș și încerca din nou, iar dacă procesarea
              încă este în curs, statusul se va actualiza automat.
            </section>
          </Reveal>
        ) : null}

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <Reveal delay={0.08}>
            <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/70 p-6 sm:p-7">
              <p className="section-kicker text-cinstit-browndeschis/72">Detalii tranzacție</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.3rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/68">
                    Total
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-cinstit-brown">
                    {formatMoney(data.total, data.currency ?? "MDL")}
                  </p>
                </div>
                <div className="rounded-[1.3rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/68">
                    Metodă de plată
                  </p>
                  <p className="mt-2 break-all text-sm font-semibold text-cinstit-brown">
                    {isFreeOrder
                      ? "Fără plată"
                      : data.paymentMethod === "cash_on_delivery"
                      ? "Plata la livrare"
                      : "Card bancar"}
                  </p>
                </div>
                <div className="rounded-[1.3rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/68">
                    Data platii
                  </p>
                  <p className="mt-2 text-base font-semibold text-cinstit-brown">
                    {formatDateTime(data.paidAt ?? data.createdAt)}
                  </p>
                </div>
                <div className="rounded-[1.3rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/68">
                    Status plată
                  </p>
                  <p className="mt-2 text-base font-semibold text-cinstit-brown">
                    {isCashOnDelivery ? "Nu se aplică" : data.gatewayStatus ?? "-"}
                  </p>
                  {!isCashOnDelivery && data.gatewayStatusCode ? (
                    <p className="mt-1 text-sm text-cinstit-browndeschis/76">
                      Cod: {data.gatewayStatusCode}
                    </p>
                  ) : null}
                </div>
                <div className="rounded-[1.3rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4 sm:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/68">
                    Card / referinte
                  </p>
                  <p className="mt-2 text-sm text-cinstit-brown">
                    {isFreeOrder
                      ? "Comanda va fi livrată fără nicio sumă de achitat."
                      : isCashOnDelivery
                      ? "Comanda va fi achitată la livrare."
                      : data.cardNumberMasked ?? "Cardul nu a fost expus aplicatiei."}
                  </p>
                  {!isCashOnDelivery && data.rrn ? (
                    <p className="mt-1 text-sm text-cinstit-browndeschis/76">RRN: {data.rrn}</p>
                  ) : null}
                  {!isCashOnDelivery && data.approval ? (
                    <p className="mt-1 text-sm text-cinstit-browndeschis/76">
                      Approval: {data.approval}
                    </p>
                  ) : null}
                </div>
              </div>

              {data.gatewayStatusMessage ? (
                <div className="mt-5 rounded-[1.25rem] border border-cinstit-brown/8 bg-white/80 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/84">
                  {data.gatewayStatusMessage}
                </div>
              ) : null}

              <div className="mt-5 rounded-[1.4rem] border border-cinstit-brown/8 bg-white/85 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/68">
                  Detaliile comenzii
                </p>
                <div className="mt-4 space-y-3">
                  {data.items.length > 0 ? (
                    data.items.map((item) => (
                      <div
                        key={`${item.name}-${item.quantity}-${item.unitPrice}`}
                        className="flex flex-col gap-4 rounded-[1rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4 sm:grid sm:grid-cols-[4.5rem_minmax(0,1fr)] md:grid-cols-[4.5rem_minmax(0,1fr)_11rem] md:items-center"
                      >
                        <div className="relative h-[7rem] w-full overflow-hidden rounded-[1rem] border border-cinstit-brown/10 bg-white sm:h-[4.5rem] sm:w-[4.5rem] sm:rounded-[0.95rem]">
                          {item.imageUrl ? (
                            <Image
                              src={getCloudinaryPresetImageUrl(item.imageUrl, "cartThumb")}
                              alt={item.name}
                              fill
                              className="object-contain p-2.5 sm:p-2"
                              sizes="(max-width: 639px) 260px, 72px"
                              unoptimized={
                                getCloudinaryPresetImageUrl(item.imageUrl, "cartThumb") !==
                                item.imageUrl
                              }
                            />
                          ) : null}
                        </div>

                        <div className="min-w-0 sm:self-center">
                          <p className="text-[1.08rem] font-semibold leading-[1.4] text-cinstit-brown sm:text-base sm:leading-7">
                            {item.name}
                          </p>
                          <p className="mt-1 text-[15px] text-cinstit-browndeschis/76 sm:text-sm">
                            {item.quantity} x {formatMoney(item.unitPrice, data.currency ?? "MDL")}
                          </p>
                        </div>

                        <div className="flex items-center justify-start sm:col-span-2 md:col-span-1 md:justify-center">
                          <p className="text-[1.7rem] font-bold leading-none text-cinstit-brown sm:text-[1.75rem] md:text-[1.45rem]">
                            {formatMoney(item.lineTotal, data.currency ?? "MDL")}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm leading-6 text-cinstit-browndeschis/80">
                      Liniile comenzii nu sunt disponibile inca.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="space-y-5">
            <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-[linear-gradient(155deg,rgba(78,31,0,0.94),rgba(116,81,45,0.96))] p-5 text-cinstit-secondary">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-secondary/72">
                Ce urmează
              </p>
              <div className="mt-4 flex items-start gap-3 text-sm leading-6 text-cinstit-secondary/88">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  {isFreeOrder
                    ? "Comanda este înregistrată fără plată și statusul ei se va actualiza când intră în procesare."
                    : "Statusul comenzii se actualizează automat imediat ce plata este confirmată sau, dacă ai ales plata la livrare, când comanda intră în procesare."}
                </p>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/70 p-5">
              <p className="section-kicker text-cinstit-browndeschis/72">Pași rapizi</p>
              <div className="mt-4 flex flex-col gap-3">
                <Link
                  href="/account"
                  className="inline-flex min-h-[3.3rem] items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-sm font-bold text-cinstit-secondary hover:bg-cinstit-browndeschis"
                >
                  <span>Vezi istoricul în cont</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/cart"
                  className="inline-flex min-h-[3.3rem] items-center justify-center rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown hover:bg-cinstit-secondary"
                >
                  Revino la coș
                </Link>
                {data.payUrl && shouldAutoRefresh ? (
                  <a
                    href={data.payUrl}
                    className="inline-flex min-h-[3.3rem] items-center justify-center rounded-full border border-cinstit-brown/10 bg-cinstit-secondary px-5 py-3 text-sm font-semibold text-cinstit-brown hover:bg-white"
                  >
                    Reia plata
                  </a>
                ) : null}
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </MotionProvider>
  );
}
