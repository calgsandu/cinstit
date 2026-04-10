"use client";

import Image from "next/image";
import { paymentAcceptanceMarks } from "@/lib/site/compliance";

type PaymentAcceptanceStripProps = {
  compact?: boolean;
};

type PaymentLabel = (typeof paymentAcceptanceMarks)[number];

const badgeClassByLabel: Record<PaymentLabel, string> = {
  MAIB: "border-sky-300/70 bg-sky-50 text-sky-950",
  Visa: "border-blue-300/70 bg-blue-50 text-blue-950",
  Mastercard: "border-orange-300/70 bg-orange-50 text-orange-950",
  Amex: "border-cyan-300/70 bg-cyan-50 text-cyan-950",
  "Apple Pay": "border-zinc-300/70 bg-zinc-50 text-zinc-950",
  "Google Pay": "border-emerald-300/70 bg-emerald-50 text-emerald-950",
};

const assetByLabel: Partial<Record<PaymentLabel, string>> = {
  MAIB: "/maib.png",
  Visa: "/visa.png",
  Mastercard: "/mastercard.png",
  Amex: "/amex.png",
  "Apple Pay": "/applepay.png",
  "Google Pay": "/googlepay.png",
};

function PaymentMark({
  compact,
  label,
}: {
  compact: boolean;
  label: PaymentLabel;
}) {
  const assetPath = assetByLabel[label];

  if (!assetPath) {
    return (
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] sm:px-3 sm:py-1.5 sm:text-xs ${
          badgeClassByLabel[label]
        }`}
      >
        {label}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border border-cinstit-brown/12 bg-white ${
        compact ? "px-1.5 py-0.75 sm:px-2.5 sm:py-1.5" : "px-2 py-1.25 sm:px-3 sm:py-2"
      }`}
    >
      <Image
        src={assetPath}
        alt={label}
        width={compact ? 56 : 80}
        height={compact ? 20 : 28}
        className={compact ? "h-3.5 w-auto object-contain sm:h-4.5" : "h-4 w-auto object-contain sm:h-5"}
      />
    </span>
  );
}

export function PaymentAcceptanceStrip({
  compact = false,
}: PaymentAcceptanceStripProps) {
  return (
    <div
      className={
        compact
          ? "flex max-w-[32rem] flex-wrap justify-center gap-2 sm:justify-start"
          : "flex flex-wrap justify-center gap-2.5 sm:justify-start"
      }
      aria-label="Metode si sisteme de plata afisate"
    >
      {paymentAcceptanceMarks.map((label) => (
        <PaymentMark key={label} compact={compact} label={label} />
      ))}
    </div>
  );
}
