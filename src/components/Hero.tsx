import Image from "next/image";
import Link from "next/link";
import { ArrowRight, LayoutGrid, Star } from "lucide-react";

function Hero() {
  return (
    <section className="relative overflow-hidden bg-cinstit-main">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.22),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.08),transparent_45%)]" />
      <div className="pointer-events-none absolute -left-28 top-36 h-52 w-52 rounded-full border-[8px] border-cinstit-secondary/26 sm:h-72 sm:w-72 sm:border-[10px] sm:border-cinstit-secondary/30" />
      <div className="pointer-events-none absolute -right-24 top-24 h-56 w-56 rounded-full border-[8px] border-cinstit-secondary/26 sm:h-80 sm:w-80 sm:border-[10px] sm:border-cinstit-secondary/32" />
      <div className="pointer-events-none absolute left-[10%] top-[20%] h-4 w-16 rounded-full bg-cinstit-red/18 sm:top-[22%] sm:h-5 sm:w-24 sm:bg-cinstit-red/22" />
      <div className="pointer-events-none absolute right-[12%] top-[22%] h-4 w-4 rounded-full bg-cinstit-secondary/70 sm:h-6 sm:w-6 sm:bg-cinstit-secondary/80" />

      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className="pointer-events-none absolute left-[1%] top-[28%] h-28 w-28 text-cinstit-secondary/45 sm:left-[3%] sm:top-[24%] sm:h-40 sm:w-40 sm:text-cinstit-secondary/55"
      >
        <path
          d="M200 24C110 18 52 84 52 146c0 38-17 59-28 70"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none absolute right-[4%] top-[18%] h-20 w-20 text-[#1d6fb8]/70 sm:right-[6%] sm:h-32 sm:w-32 sm:text-[#1d6fb8]"
      >
        <path
          d="M26 166c41 0 78-33 78-75 0-24 15-43 44-61"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M154 42c-14 5-27 18-33 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[12%] top-[70%] h-10 w-10 text-cinstit-red/55 sm:left-[14%] sm:top-[66%] sm:h-16 sm:w-16 sm:text-cinstit-red/65"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-[12%] top-[68%] h-8 w-8 text-[#1d6fb8]/80 sm:right-[18%] sm:top-[64%] sm:h-12 sm:w-12 sm:text-[#1d6fb8]"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute left-[18%] top-[14%] h-7 w-16 text-cinstit-red/30 sm:top-[16%] sm:h-10 sm:w-24 sm:text-cinstit-red/40"
      >
        <path
          d="M12 48c20-26 42-26 64 0s44 26 64 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <div className="pointer-events-none absolute left-[8%] top-[17%] h-2.5 w-2.5 rounded-full bg-cinstit-red/45 sm:h-3 sm:w-3 sm:bg-cinstit-red/55" />
      <div className="pointer-events-none absolute left-[13%] top-[15%] hidden h-2 w-2 rounded-full bg-[#1d6fb8] sm:block" />
      <div className="pointer-events-none absolute left-[28%] top-[12%] hidden h-2.5 w-2.5 rounded-full bg-cinstit-red/45 sm:block" />
      <div className="pointer-events-none absolute right-[14%] top-[30%] h-2.5 w-2.5 rounded-full bg-cinstit-red/45 sm:h-3 sm:w-3 sm:bg-cinstit-red/55" />
      <div className="pointer-events-none absolute right-[10%] top-[34%] hidden h-2 w-2 rounded-full bg-[#1d6fb8] sm:block" />
      <div className="pointer-events-none absolute right-[22%] top-[17%] hidden h-4 w-10 rotate-[35deg] rounded-full bg-cinstit-red/18 sm:block" />
      <div className="pointer-events-none absolute right-[24%] top-[74%] hidden h-4 w-16 -rotate-[28deg] rounded-full bg-[#1d6fb8]/25 sm:block" />

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[38%] top-[18%] hidden h-10 w-10 text-[#1d6fb8]/80 sm:block"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 80"
        className="pointer-events-none absolute right-[30%] top-[14%] hidden h-8 w-20 text-[#1d6fb8]/35 sm:block"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <div className="site-container relative pb-16 pt-20 sm:pb-20 sm:pt-24 md:pb-20 md:pt-28 lg:pb-20 lg:pt-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:gap-20">
          <div className="relative z-10 text-left">
            <div className="w-full max-w-none space-y-5 sm:space-y-7 md:space-y-8 lg:max-w-[46rem]">
              <p className="section-kicker text-cinstit-brown/80">
                Cinstit, retailer nou din Republica Moldova
              </p>

              <h1 className="section-title max-w-none text-cinstit-brown leading-[0.98] tracking-[0.008em] sm:max-w-none sm:leading-[0.96] md:max-w-none md:leading-[0.98] md:tracking-[0.01em] lg:max-w-[15ch] lg:leading-[1.03] lg:tracking-[0.012em]">
                Internet-magazin pentru casa,
                <span className="mt-3 block">familie si business.</span>
              </h1>

              <div className="max-w-none space-y-3 text-cinstit-brown/88 sm:max-w-[44ch] sm:space-y-4 md:max-w-none lg:max-w-[46ch]">
                <p className="text-[1.04rem] leading-8 sm:text-[1.08rem] sm:leading-8">
                  Cinstit aduna intr-un singur loc electronica, electrocasnice,
                  casa si gradina, auto, sport, pet shop si alte categorii
                  esentiale pentru fiecare zi.
                </p>
                <p className="text-[1.04rem] leading-8 sm:text-[1.08rem] sm:leading-8">
                  Suntem un brand nou din Republica Moldova, construit pentru
                  cumparaturi simple, selectie clara si oferte relevante pentru
                  familie, hobby si business.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:flex sm:flex-row sm:gap-4 sm:pt-2">
                <Link
                  href="#categorii"
                  className="group inline-flex w-full items-center justify-between gap-1.5 rounded-full bg-cinstit-brown px-2.5 py-3 text-xs font-bold text-cinstit-secondary shadow-[0_22px_40px_-26px_rgba(78,31,0,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-cinstit-browndeschis hover:shadow-[0_28px_46px_-24px_rgba(78,31,0,0.72)] sm:min-w-[230px] sm:gap-4 sm:px-5 sm:text-sm"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cinstit-secondary/12 transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
                    <LayoutGrid className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                  </span>
                  <span className="min-w-0 flex-1 text-center leading-tight tracking-[-0.01em]">
                    Exploreaza categoriile
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cinstit-secondary/12 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-11 sm:w-11">
                    <ArrowRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                  </span>
                </Link>
                <Link
                  href="#produse-top"
                  className="group inline-flex w-full items-center justify-between gap-1.5 rounded-full border border-cinstit-brown/16 bg-cinstit-secondary/72 px-2.5 py-3 text-xs font-semibold text-cinstit-brown shadow-[0_16px_30px_-24px_rgba(78,31,0,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-cinstit-secondary hover:shadow-[0_24px_42px_-24px_rgba(78,31,0,0.34)] sm:min-w-[230px] sm:gap-4 sm:px-5 sm:text-sm"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cinstit-main/22 transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
                    <Star className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                  </span>
                  <span className="min-w-0 flex-1 text-center leading-tight tracking-[-0.01em]">
                    Vezi produsele top
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white/35 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-11 sm:w-11">
                    <ArrowRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="relative min-h-[300px] sm:min-h-[360px] md:mx-auto md:w-full md:max-w-[40rem] md:min-h-[420px] lg:mx-0 lg:min-h-[520px] lg:max-w-none">
            <svg
              aria-hidden="true"
              viewBox="0 0 160 160"
              className="pointer-events-none absolute -left-2 top-18 hidden h-20 w-20 text-cinstit-secondary/55 sm:block"
            >
              <path
                d="M120 18c-36 6-62 34-60 68 1 19-8 34-20 46"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </svg>
            <div className="pointer-events-none absolute right-4 top-2 h-10 w-10 rounded-full bg-cinstit-secondary/60 sm:h-14 sm:w-14 sm:bg-cinstit-secondary/65" />
            <div className="pointer-events-none absolute right-16 top-18 hidden h-3 w-3 rounded-full bg-cinstit-red/60 sm:block" />
            <div className="pointer-events-none absolute left-[8%] bottom-[18%] hidden h-2 w-2 rounded-full bg-[#1d6fb8] sm:block" />
            <div className="pointer-events-none absolute left-[14%] top-[8%] hidden h-3 w-3 rounded-full bg-[#1d6fb8]/75 sm:block" />
            <div className="pointer-events-none absolute right-[6%] bottom-[20%] hidden h-3 w-3 rounded-full bg-cinstit-red/55 sm:block" />

            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="pointer-events-none absolute right-[18%] top-[10%] hidden h-10 w-10 text-cinstit-red/65 sm:block"
            >
              <path
                d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
                fill="currentColor"
              />
            </svg>

            <svg
              aria-hidden="true"
              viewBox="0 0 200 120"
              className="pointer-events-none absolute right-[2%] bottom-[12%] hidden h-14 w-24 text-cinstit-red/35 sm:block"
            >
              <path
                d="M18 24c8 16 18 28 32 36 18 10 34 10 54-2"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M110 58c12 0 22-10 32-28"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </svg>

            <div className="absolute left-1/2 top-1/2 w-full max-w-[340px] -translate-x-1/2 -translate-y-1/2 sm:max-w-[420px] md:max-w-[34rem] lg:max-w-[540px]">
              <div className="relative">
                <div className="absolute inset-x-12 bottom-6 h-10 rounded-full bg-cinstit-brown/10 blur-2xl sm:inset-x-14 sm:bottom-8 sm:h-14 sm:bg-cinstit-brown/12" />
                <Image
                  src="/heroresized.png"
                  alt="Ilustratie principala Cinstit"
                  width={760}
                  height={620}
                  className="relative z-10 h-auto w-full object-contain"
                  priority
                />
              </div>
            </div>

          </div>
        </div>
      </div>

      <div className="section-wave -bottom-px text-cinstit-secondary">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0,64L48,64C96,64,192,64,288,74.7C384,85,480,107,576,112C672,117,768,107,864,90.7C960,75,1056,53,1152,42.7C1248,32,1344,32,1392,32L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z"
          />
        </svg>
      </div>
    </section>
  );
}

export default Hero;
