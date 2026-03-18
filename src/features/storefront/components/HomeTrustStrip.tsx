import { CreditCard, RotateCcw, Truck } from "lucide-react";

const trustItems = [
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
            <div className="max-w-[34rem] space-y-6 lg:max-w-[36rem]">
              <div className="flex items-center gap-3">
                <span className="h-1.5 w-14 rounded-full bg-cinstit-brown/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-cinstit-red/55" />
              </div>
              <h2 className="section-title max-w-[10ch] [text-wrap:balance]">
                De ce să ne alegi pe noi
              </h2>
              <p className="section-copy max-w-[33ch] text-cinstit-brown/92">
                Construim o experiență simplă, clară și serioasă, de la alegerea
                produsului până la livrare, plată și eventual retur.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          {trustItems.map((item, index) => {
            const Icon = item.icon;

            return (
              <article
                key={item.title}
                className={`relative overflow-hidden rounded-[1.75rem] border border-cinstit-brown/12 bg-[#fff7df] px-5 py-6 shadow-[0_28px_52px_-38px_rgba(78,31,0,0.28)] ${
                  index === 2 ? "md:col-span-2 md:grid md:grid-cols-[auto_minmax(0,1fr)] md:items-start md:gap-5 md:px-6 md:py-6" : ""
                }`}
              >
                <div className="pointer-events-none absolute right-4 top-5 h-16 w-16 rounded-full bg-white/18 blur-2xl" />
                {index === 2 ? (
                  <div className="pointer-events-none absolute -right-6 bottom-0 h-32 w-32 rounded-full border-[10px] border-cinstit-main/14" />
                ) : null}
                <div className={`mb-4 flex items-center gap-3.5 ${index === 2 ? "md:mb-0 md:pt-1" : ""}`}>
                  <div className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white ${item.accent} ${index === 2 ? "md:h-14 md:w-14" : ""}`}>
                    <Icon className={index === 2 ? "h-6 w-6" : "h-5 w-5"} />
                  </div>
                  <h3 className={`font-semibold leading-tight tracking-[-0.02em] text-cinstit-brown ${index === 2 ? "text-[1.48rem] md:hidden" : "text-[1.4rem]"}`}>
                    {item.title}
                  </h3>
                </div>
                <div className={index === 2 ? "md:block" : ""}>
                  {index === 2 ? (
                    <h3 className="hidden text-[1.55rem] font-semibold leading-tight tracking-[-0.02em] text-cinstit-brown md:block">
                      {item.title}
                    </h3>
                  ) : null}
                  <p className={`text-[0.97rem] leading-7 text-cinstit-browndeschis/88 ${index === 2 ? "max-w-[48ch] md:mt-2" : "max-w-[28ch]"}`}>
                    {item.description}
                  </p>
                </div>
              </article>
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
