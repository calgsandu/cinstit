import { CreditCard, RotateCcw, Truck, type LucideIcon } from "lucide-react";

type TrustItem = {
  icon: LucideIcon;
  title: string;
  accent: string;
  description: string;
};

const trustItems: TrustItem[] = [
  {
    icon: Truck,
    title: "Livrare rapidă și clară",
    accent: "text-cinstit-red/72",
    description:
      "Expediem simplu și transparent, cu actualizări clare despre comandă și timpi de livrare.",
  },
  {
    icon: CreditCard,
    title: "Plată sigură și flexibilă",
    accent: "text-[#1d6fb8]/80",
    description:
      "Checkout securizat, metode de plată familiare și confirmări operaționale fără pași confuzi.",
  },
  {
    icon: RotateCcw,
    title: "Retur fără complicații",
    accent: "text-cinstit-brown/72",
    description:
      "Dacă produsul nu ți se potrivește, procesul de retur rămâne clar, rapid și ușor de urmărit.",
  },
];

const cardTitleClass =
  "min-w-0 text-[1.4rem] font-semibold leading-tight text-cinstit-brown";
const iconBoxClass =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white";
const iconClass = "h-5 w-5";

function TrustCard({
  item,
  isWide,
}: {
  item: TrustItem;
  isWide?: boolean;
}) {
  const Icon = item.icon;

  return (
    <article
      className={`relative overflow-hidden rounded-[1.75rem] border border-cinstit-brown/12 bg-[#fff7df] px-5 py-6 shadow-[0_28px_52px_-38px_rgba(78,31,0,0.28)] ${
        isWide ? "md:col-span-2 md:px-6 md:py-6" : ""
      }`}
    >
      <div className="pointer-events-none absolute right-4 top-5 h-16 w-16 rounded-full bg-white/18 blur-2xl" />
      {isWide ? (
        <div className="pointer-events-none absolute -right-6 bottom-0 h-32 w-32 rounded-full border-[10px] border-cinstit-main/14" />
      ) : null}
      <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3.5">
        <div className={`${iconBoxClass} ${item.accent}`}>
          <Icon className={iconClass} />
        </div>
        <h3 className={cardTitleClass}>{item.title}</h3>
      </div>
      <p className="text-[0.95rem] leading-7 text-cinstit-browndeschis/88 sm:text-[0.97rem]">
        {item.description}
      </p>
    </article>
  );
}

export default function HomeTrustStrip() {
  return (
    <section className="relative overflow-hidden bg-cinstit-main py-20 md:py-24">
      <div className="pointer-events-none absolute inset-0 pattern-confetti opacity-55" />
      <div className="pointer-events-none absolute -left-16 top-12 h-40 w-40 rounded-full border-[8px] border-cinstit-secondary/24" />
      <div className="pointer-events-none absolute right-[8%] top-12 h-3 w-3 rounded-full bg-cinstit-red/55" />
      <div className="pointer-events-none absolute left-[16%] top-[24%] h-2.5 w-2.5 rounded-full bg-[#1d6fb8]/90" />
      <div className="pointer-events-none absolute right-[14%] bottom-14 h-14 w-14 rounded-full border-4 border-cinstit-secondary/26" />
      <div className="pointer-events-none absolute left-[22%] bottom-[18%] h-4 w-10 rotate-[28deg] rounded-full bg-cinstit-red/14" />
      <div className="pointer-events-none absolute right-[24%] top-[24%] h-4 w-12 -rotate-[26deg] rounded-full bg-cinstit-red/14" />

      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute left-[14%] top-[16%] h-8 w-20 text-cinstit-red/35"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 80"
        className="pointer-events-none absolute right-[16%] top-[18%] h-8 w-20 text-[#1d6fb8]/30"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <div className="section-wave -top-px rotate-180 text-[#f8f4e1]">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0,60L48,60C96,60,192,60,288,71C384,82,480,104,576,109C672,114,768,102,864,88C960,74,1056,58,1152,50C1248,42,1344,42,1392,42L1440,42L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z"
          />
        </svg>
      </div>

      <div className="site-container relative">
        <div className="grid gap-6 lg:grid-cols-[minmax(280px,0.78fr)_minmax(0,1.22fr)] lg:items-stretch lg:gap-8 xl:gap-10">
          <div className="relative flex h-full items-center overflow-hidden px-2 py-3 lg:px-1 lg:py-2">
            <div className="w-full space-y-6">
              <div className="flex items-center gap-3">
                <span className="h-1.5 w-14 rounded-full bg-cinstit-brown/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-cinstit-red/55" />
              </div>
              <h2 className="font-anton text-[3.1rem] leading-[0.9] text-cinstit-brown sm:text-[4.35rem] lg:text-[4.75rem] lg:leading-[0.95]">
                De ce să ne alegi pe noi
              </h2>
              <p className="section-copy text-cinstit-brown/92">
                Construim o experiență simplă, clară și serioasă, de la alegerea produsului până la livrare, plată și eventual retur.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            {trustItems.map((item, index) => {
              return (
                <TrustCard
                  key={item.title}
                  item={item}
                  isWide={index === 2}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="section-wave -bottom-px text-[#f8f4e1]">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0,60L48,60C96,60,192,60,288,71C384,82,480,104,576,109C672,114,768,102,864,88C960,74,1056,58,1152,50C1248,42,1344,42,1392,42L1440,42L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z"
          />
        </svg>
      </div>
    </section>
  );
}
