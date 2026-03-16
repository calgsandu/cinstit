"use client";

import { Suspense } from "react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import HeroImage from "./HeroImage";
import HeroImageFallback from "./HeroImageFallback";

export default function HeroImageScene() {
  return (
    <MotionProvider>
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

      <Reveal
        delay={0.12}
        className="absolute left-1/2 top-1/2 w-full max-w-[340px] -translate-x-1/2 -translate-y-1/2 sm:max-w-[420px] md:max-w-[34rem] lg:max-w-[540px]"
      >
        <div className="relative">
          <div className="absolute inset-x-12 bottom-6 h-10 rounded-full bg-cinstit-brown/10 blur-2xl sm:inset-x-14 sm:bottom-8 sm:h-14 sm:bg-cinstit-brown/12" />
          <Suspense fallback={<HeroImageFallback />}>
            <HeroImage
              src="/heroresized.png"
              alt="Ilustratie principala Cinstit"
              width={760}
              height={620}
              className="relative z-10 h-auto w-full object-contain"
              priority
              sizes="(max-width: 640px) 340px, (max-width: 768px) 420px, (max-width: 1024px) 544px, (max-width: 1280px) 540px, 760px"
            />
          </Suspense>
        </div>
      </Reveal>
    </MotionProvider>
  );
}
