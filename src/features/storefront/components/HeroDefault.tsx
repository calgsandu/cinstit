import Link from "next/link";
import { ArrowRight, LayoutGrid, Star } from "lucide-react";
import HeroImageScene from "./HeroImageScene";

export default function HeroDefault() {
  return (
    <section className="relative overflow-hidden bg-cinstit-main">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.22),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.08),transparent_45%)]" />
      <div className="pointer-events-none absolute -left-28 top-20 h-52 w-52 rounded-full border-[8px] border-cinstit-secondary/26 sm:h-72 sm:w-72 sm:border-[10px] sm:border-cinstit-secondary/30" />
      <div className="pointer-events-none absolute -right-24 top-10 h-56 w-56 rounded-full border-[8px] border-cinstit-secondary/26 sm:h-80 sm:w-80 sm:border-[10px] sm:border-cinstit-secondary/32" />

      <div className="site-container relative pb-10 pt-10 sm:pb-12 sm:pt-12 lg:pb-14 lg:pt-14">
        <div className="mx-auto grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.72fr)] lg:gap-12">
          <div className="relative z-10 text-left">
            <div className="w-full space-y-5 lg:max-w-[40rem]">
              <h1 className="display-title">
                Electronică, casă, auto, sport și pet shop.
              </h1>

              <p className="text-base leading-7 text-cinstit-brown/88 sm:text-[1.05rem]">
                Peste 20 de categorii, livrare în toată Moldova.
              </p>

              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-row sm:gap-3.5">
                <Link
                  href="#categorii"
                  className="group inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-cinstit-brown px-3 py-3 text-sm font-bold text-cinstit-secondary shadow-[0_22px_40px_-26px_rgba(78,31,0,0.7)] transition hover:bg-cinstit-browndeschis sm:w-auto sm:px-6"
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                  <span>Cumpără acum</span>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" />
                </Link>
                <Link
                  href="/produse-top"
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-cinstit-brown/16 bg-cinstit-secondary/72 px-3 py-3 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary sm:w-auto sm:px-6"
                >
                  <Star className="h-4 w-4 shrink-0" />
                  <span>Produse top</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="relative min-h-[190px] sm:min-h-[240px] md:mx-auto md:w-full md:max-w-[27rem] md:min-h-[270px] lg:mx-0 lg:min-h-[320px] lg:max-w-none">
            <HeroImageScene />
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
