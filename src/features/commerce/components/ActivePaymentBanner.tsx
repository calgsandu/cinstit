import { ArrowRight } from "lucide-react";

type ActivePaymentSummary = {
  orderPublicId: string | null;
  payUrl: string | null;
  expiresAt: string | null;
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

export default function ActivePaymentBanner({
  activePayment,
  title = "Ai deja o sesiune de plată deschisă pentru această comandă.",
  description = "Reia plata fără să creezi o comandă nouă. Dacă sesiunea expiră, coșul este restaurat și poți încerca din nou.",
}: {
  activePayment:
    | ActivePaymentSummary
    | null
    | undefined;
  title?: string;
  description?: string;
}) {
  if (!activePayment?.payUrl) return null;

  return (
    <section className="rounded-[1.75rem] border border-amber-300/70 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="section-kicker text-cinstit-browndeschis/72">Sesiune activă</p>
          <h2 className="text-2xl font-semibold text-cinstit-brown">{title}</h2>
          <p className="max-w-[54ch] text-sm leading-6 text-cinstit-browndeschis/84 sm:text-base">
            {description}
          </p>
          <div className="flex flex-wrap gap-3 text-sm text-cinstit-browndeschis/80">
            <span className="rounded-full bg-white/80 px-3 py-1.5">
              Comanda: {activePayment.orderPublicId ?? "în curs"}
            </span>
            {activePayment.expiresAt ? (
              <span className="rounded-full bg-white/80 px-3 py-1.5">
                Expiră: {formatShortDateTime(activePayment.expiresAt)}
              </span>
            ) : null}
          </div>
        </div>

        <a
          href={activePayment.payUrl}
          className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-full bg-cinstit-brown px-6 py-3 text-base font-bold text-cinstit-secondary hover:bg-cinstit-browndeschis"
        >
          <span>Reia plata</span>
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}
