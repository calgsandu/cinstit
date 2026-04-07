"use client";

import { useState, useTransition } from "react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { subscribeToNewsletterAction } from "@/features/storefront/actions/newsletter";

function Newsletter() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [messageStatus, setMessageStatus] = useState<"success" | "info" | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setMessageStatus(null);
    setErrorMessage(null);

    startTransition(async () => {
      const result = await subscribeToNewsletterAction({ email });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setMessage(result.message);
      setMessageStatus(result.status);
      setEmail("");
    });
  };

  return (
    <MotionProvider>
      <section className="section-spacing relative overflow-hidden bg-cinstit-main py-20 md:py-24">
      <div className="absolute inset-0 pattern-confetti opacity-60" />
      <div className="pointer-events-none absolute -left-16 top-20 h-48 w-48 rounded-full border-[8px] border-cinstit-secondary/25" />
      <div className="pointer-events-none absolute right-[8%] top-16 h-3 w-3 rounded-full bg-cinstit-red/55" />
      <div className="pointer-events-none absolute left-[12%] top-[24%] h-2.5 w-2.5 rounded-full bg-[#1d6fb8]/90" />
      <div className="pointer-events-none absolute left-[22%] top-[16%] h-3 w-3 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute right-[15%] top-[28%] h-2.5 w-2.5 rounded-full bg-[#1d6fb8]/85" />
      <div className="pointer-events-none absolute left-[16%] bottom-[18%] h-3 w-3 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute right-[12%] bottom-16 h-16 w-16 rounded-full border-4 border-cinstit-secondary/30" />
      <div className="pointer-events-none absolute right-[24%] bottom-[18%] h-4 w-12 -rotate-[24deg] rounded-full bg-cinstit-red/16" />
      <div className="pointer-events-none absolute left-[30%] bottom-[14%] h-4 w-10 rotate-[28deg] rounded-full bg-[#1d6fb8]/12" />

      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute left-[14%] top-[18%] h-8 w-20 text-cinstit-red/35"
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
        className="pointer-events-none absolute right-[18%] top-[16%] h-8 w-20 text-[#1d6fb8]/30"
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
        viewBox="0 0 220 220"
        className="pointer-events-none absolute right-[6%] bottom-[22%] h-16 w-16 text-[#1d6fb8]/55"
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
        className="pointer-events-none absolute left-[8%] bottom-[24%] h-10 w-10 text-cinstit-red/55"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-[28%] top-[24%] h-8 w-8 text-[#1d6fb8]/75"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 160 100"
        className="pointer-events-none absolute left-[6%] top-[56%] h-10 w-16 text-cinstit-secondary/35"
      >
        <path
          d="M18 82c0-28 20-46 54-54"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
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
        <Reveal>
          <div className="rounded-[2rem] bg-white/40 p-8 shadow-[0_30px_70px_-40px_rgba(78,31,0,0.42)] backdrop-blur-sm md:p-10 xl:px-12">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.04fr)_minmax(390px,520px)] lg:items-center lg:gap-12 xl:grid-cols-[minmax(0,1.08fr)_minmax(430px,560px)]">
            <Reveal delay={0.06} className="space-y-4">
              <p className="section-kicker">Newsletter</p>
              <h2 className="section-title max-w-[16ch] [text-wrap:balance] lg:max-w-[18ch]">
                Oferte noi direct în inbox.
              </h2>
              <p className="section-copy max-w-2xl">
                Primești reduceri, produse noi și selecții utile fără să cauți
                prin tot site-ul. Un email scurt, când chiar avem ceva bun.
              </p>
            </Reveal>

            <Reveal delay={0.14}>
              <form
                className="space-y-4 rounded-[1.75rem] border border-cinstit-brown/10 bg-cinstit-secondary/78 p-5 shadow-[0_18px_40px_-30px_rgba(78,31,0,0.35)]"
                onSubmit={handleSubmit}
              >
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-cinstit-brown">
                  Adresa ta de email
                </span>
                <input
                  type="email"
                  name="email"
                  placeholder="exemplu@email.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-full border border-cinstit-brown/12 bg-white px-5 py-3 text-cinstit-brown outline-none placeholder:text-cinstit-brown/45"
                />
              </label>

              {message ? (
                <div
                  className={`rounded-[1.1rem] px-4 py-3 text-sm font-medium ${
                    messageStatus === "info"
                      ? "border border-cinstit-brown/12 bg-white/72 text-cinstit-brown"
                      : "border border-emerald-700/15 bg-emerald-50 text-emerald-900"
                  }`}
                >
                  {message}
                </div>
              ) : null}

              {errorMessage ? (
                <div className="rounded-[1.1rem] border border-cinstit-red/18 bg-cinstit-red/8 px-4 py-3 text-sm font-medium text-cinstit-red">
                  {errorMessage}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center rounded-full bg-cinstit-brown px-7 py-3 text-sm font-bold text-cinstit-secondary shadow-[0_18px_36px_-24px_rgba(78,31,0,0.58)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-cinstit-browndeschis hover:shadow-[0_26px_44px_-22px_rgba(78,31,0,0.62)]"
              >
                {isPending ? "Se procesează..." : "Aboneaza-mă"}
              </button>

              <p className="text-xs leading-6 text-cinstit-brown/65">
                Fără spam. Doar noutăți, promoții și selecții ocazionale.
              </p>
              </form>
            </Reveal>
          </div>
          </div>
        </Reveal>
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
    </MotionProvider>
  );
}

export default Newsletter;
