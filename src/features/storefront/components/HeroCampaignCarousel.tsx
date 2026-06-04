"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "@/lib/utils";
import type { HeroCampaign } from "@/features/admin-campaigns/types";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";

type HeroCampaignCarouselProps = {
  campaigns: HeroCampaign[];
  variant?: "primary" | "secondary";
};

const AUTO_PLAY_MS = 5000;
const COUNTDOWN_TICK_MS = 1000;
const imageBlurPlaceholder =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

type CountdownSnapshot = {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  isExpired: boolean;
};

const getCountdownSnapshot = (
  endsAt: string,
  now = Date.now(),
): CountdownSnapshot => {
  const distance = new Date(endsAt).getTime() - now;

  if (!Number.isFinite(distance) || distance <= 0) {
    return {
      days: "00",
      hours: "00",
      minutes: "00",
      seconds: "00",
      isExpired: true,
    };
  }

  const totalSeconds = Math.floor(distance / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    isExpired: false,
  };
};

const getCampaignHref = (campaign: HeroCampaign) => {
  if (!campaign.href) return null;

  try {
    const isAbsolute = /^https?:\/\//i.test(campaign.href);
    const url = new URL(campaign.href, "http://localhost");

    if (url.pathname === "/cauta") {
      url.searchParams.set("campanie", campaign.id);
    }

    if (isAbsolute) {
      return url.toString();
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return campaign.href;
  }
};

function CampaignSlide({
  campaign,
  priority = false,
  now,
}: {
  campaign: HeroCampaign;
  priority?: boolean;
  now: number;
}) {
  const desktopUrl = campaign.desktopImageUrl ?? campaign.mobileImageUrl;
  const mobileUrl = campaign.mobileImageUrl ?? campaign.desktopImageUrl;
  const desktopImage = desktopUrl
    ? getCloudinaryImageProps(desktopUrl, "heroDesktop")
    : null;
  const mobileImage = mobileUrl
    ? getCloudinaryImageProps(mobileUrl, "heroMobile")
    : null;
  const desktopAsMobileImage = desktopUrl
    ? getCloudinaryImageProps(desktopUrl, "heroMobile")
    : null;
  const mobileAsDesktopImage = mobileUrl
    ? getCloudinaryImageProps(mobileUrl, "heroDesktop")
    : null;

  if (!desktopUrl && !mobileUrl) {
    return null;
  }

  const countdown = getCountdownSnapshot(campaign.endsAt, now);
  const segments = countdown.isExpired
    ? []
    : [
        { label: "Zile", value: countdown.days },
        { label: "Ore", value: countdown.hours },
        { label: "Min", value: countdown.minutes },
        { label: "Sec", value: countdown.seconds },
      ];

  const totalDuration =
    new Date(campaign.endsAt).getTime() -
    new Date(campaign.startsAt).getTime();
  const elapsed = now - new Date(campaign.startsAt).getTime();
  const progressPercent =
    totalDuration > 0
      ? Math.min(100, Math.max(0, (elapsed / totalDuration) * 100))
      : 0;

  const daysLeft = parseInt(countdown.days, 10);
  const isUrgent = !countdown.isExpired && daysLeft < 3;

  const formattedEndDate = new Intl.DateTimeFormat("ro-RO", {
    day: "2-digit",
    month: "short",
  }).format(new Date(campaign.endsAt));

  const imageContent = (
    <>
      {desktopUrl ? (
        <Image
          src={desktopImage?.src ?? desktopUrl}
          alt={campaign.name}
          fill
          sizes="(max-width: 1024px) 100vw, 68vw"
          priority={priority}
          placeholder="blur"
          blurDataURL={imageBlurPlaceholder}
          className={cn(
            "hidden object-cover object-center md:block",
            mobileUrl && "md:block",
          )}
          unoptimized={desktopImage?.unoptimized ?? false}
        />
      ) : null}
      {mobileUrl ? (
        <Image
          src={mobileImage?.src ?? mobileUrl}
          alt={campaign.name}
          fill
          sizes="100vw"
          priority={priority}
          placeholder="blur"
          blurDataURL={imageBlurPlaceholder}
          className="object-cover object-[50%_50%] md:hidden"
          unoptimized={mobileImage?.unoptimized ?? false}
        />
      ) : null}
      {!mobileUrl && desktopUrl ? (
        <Image
          src={desktopAsMobileImage?.src ?? desktopUrl}
          alt={campaign.name}
          fill
          sizes="100vw"
          priority={priority}
          placeholder="blur"
          blurDataURL={imageBlurPlaceholder}
          className="object-cover object-[50%_50%] md:hidden"
          unoptimized={desktopAsMobileImage?.unoptimized ?? false}
        />
      ) : null}
      {!desktopUrl && mobileUrl ? (
        <Image
          src={mobileAsDesktopImage?.src ?? mobileUrl}
          alt={campaign.name}
          fill
          sizes="(max-width: 1024px) 100vw, 68vw"
          priority={priority}
          placeholder="blur"
          blurDataURL={imageBlurPlaceholder}
          className="hidden object-cover object-center md:block"
          unoptimized={mobileAsDesktopImage?.unoptimized ?? false}
        />
      ) : null}
    </>
  );

  const campaignHref = getCampaignHref(campaign);
  const isExternal = campaignHref ? /^https?:\/\//i.test(campaignHref) : false;

  const imageNode = (
    <div className="relative overflow-hidden rounded-[1.55rem] bg-cinstit-secondary">
      <div className="relative aspect-[4/5] md:aspect-[16/9]">
        {imageContent}
      </div>
    </div>
  );

  const imageBlock = campaignHref ? (
    <Link
      href={campaignHref}
      className="block h-full w-full"
      {...(isExternal ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {imageNode}
    </Link>
  ) : (
    imageNode
  );

  return (
    <div className="grid gap-3 p-3 sm:gap-4 sm:p-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(16.5rem,0.54fr)] lg:items-stretch">
      {imageBlock}

      <div className="flex min-h-full">
        <div className="relative flex w-full flex-col overflow-hidden rounded-[1.45rem] border border-cinstit-brown/10 bg-[#fbf7ea] px-5 py-5 sm:px-6 sm:py-6 lg:justify-center">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cinstit-brown/10 bg-white px-3 py-1.5 text-[0.62rem] font-black uppercase tracking-[0.18em] text-cinstit-browndeschis/58">
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Campanie activă
          </div>

          <div className="relative mt-3.5 space-y-3">
            <h3 className="line-clamp-3 text-xl font-black leading-[1.02] tracking-[-0.03em] text-cinstit-brown sm:text-[1.6rem]">
              {campaign.name}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-full bg-cinstit-main px-3 py-1.5 text-xs font-bold text-cinstit-brown">
                pana pe {formattedEndDate}
              </div>
              <div className="rounded-full border border-cinstit-brown/10 bg-white px-3 py-1.5 text-xs font-semibold text-cinstit-browndeschis/68">
                {countdown.isExpired
                  ? "Campania s-a încheiat"
                  : isUrgent
                    ? "Ultimele zile!"
                    : "Ofertă limitată"}
              </div>
            </div>
          </div>

          <div className="my-4 h-px bg-cinstit-brown/8" />

          {!countdown.isExpired ? (
            <div className="relative lg:my-auto">
              <p className="mb-2.5 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-cinstit-browndeschis/46">
                Se termină în
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {segments.map((segment) => (
                  <div
                    key={segment.label}
                    className="flex min-w-0 flex-col items-center justify-center rounded-[0.78rem] border border-cinstit-brown/8 bg-white px-1 py-2.5 shadow-[0_10px_18px_-16px_rgba(78,31,0,0.28)] sm:rounded-[0.9rem] sm:py-3 lg:rounded-[0.95rem]"
                  >
                    <div
                      suppressHydrationWarning
                      className="text-[1.06rem] font-black leading-none tracking-[-0.04em] text-cinstit-brown sm:text-[1.34rem]"
                    >
                      {segment.value}
                    </div>
                    <div className="mt-1 text-[0.4rem] font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/42 sm:mt-1.5 sm:text-[0.52rem]">
                      {segment.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <div className="overflow-hidden rounded-full bg-cinstit-brown/8">
                  <div
                    className="h-1 rounded-full bg-cinstit-main transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between">
                  <span className="text-[0.5rem] font-medium text-cinstit-browndeschis/34">Start</span>
                  <span className="text-[0.5rem] font-medium text-cinstit-browndeschis/34">Sfârșit</span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-auto pt-5">
            {campaignHref ? (
              <Link
                href={campaignHref}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-cinstit-main px-4 py-2.5 text-sm font-bold text-cinstit-brown transition hover:brightness-110 active:scale-[0.98]"
                {...(isExternal ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                Vezi campania
                <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroCampaignCarousel({
  campaigns,
  variant = "primary",
}: HeroCampaignCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: campaigns.length > 1,
    align: "start",
    skipSnaps: false,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!emblaApi) return;

    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi || campaigns.length <= 1) return;

    const intervalId = window.setInterval(() => {
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext();
        return;
      }
      emblaApi.scrollTo(0);
    }, AUTO_PLAY_MS);

    return () => window.clearInterval(intervalId);
  }, [campaigns.length, emblaApi]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, COUNTDOWN_TICK_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-[#f8f4e1]",
        variant === "secondary" && "bg-cinstit-secondary pt-2 sm:pt-4",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-[62%]", variant === "secondary" && "hidden")} />
      <div
        className={cn(
          "pointer-events-none absolute -left-16 top-12 h-40 w-40 rounded-full border-[10px] border-cinstit-main/18 sm:-left-10 sm:h-56 sm:w-56",
          variant === "secondary" && "top-6 h-28 w-28 border-[8px] sm:h-40 sm:w-40",
        )}
      />
      <div className="pointer-events-none absolute right-[8%] top-[16%] hidden h-4 w-16 rounded-full bg-cinstit-red/14 sm:block" />
      <div className="pointer-events-none absolute left-[12%] top-[74%] hidden h-3 w-3 rounded-full bg-cinstit-red/45 sm:block" />
      <div className="pointer-events-none absolute right-[18%] top-[72%] hidden h-8 w-14 -rotate-[28deg] rounded-full bg-[#1d6fb8]/12 sm:block" />

      <div
        className={cn(
          "site-container relative pb-10 pt-14 sm:pb-12 sm:pt-16 md:pb-14 md:pt-18",
          variant === "primary" && "pt-8 sm:pt-10 md:pt-12",
          variant === "secondary" && "pb-12 pt-4 sm:pb-14 sm:pt-6 md:pb-16 md:pt-8",
        )}
      >
        {variant === "secondary" ? (
          <div className="mb-4 sm:mb-5">
            <p className="section-kicker text-cinstit-brown/78">
              Campanii promotionale active
            </p>
            <h2 className="font-anton text-[2.1rem] leading-[0.95] text-cinstit-brown sm:text-[2.6rem]">
              Promotii selectate
            </h2>
          </div>
        ) : null}

        <div
          className={cn(
            "relative overflow-hidden rounded-[2rem] border border-cinstit-brown/10 bg-white/84 sm:rounded-[2.4rem]",
            variant === "secondary" && "bg-white/92",
          )}
        >
          <div className="overflow-hidden rounded-[inherit] bg-[#f8f4e1]">
            <div ref={emblaRef} className="overflow-hidden">
              <div className="flex">
                {campaigns.map((campaign, index) => (
                  <div key={campaign.id} className="min-w-0 flex-[0_0_100%]">
                    <CampaignSlide
                      campaign={campaign}
                      priority={index === 0}
                      now={now}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {campaigns.length > 1 ? (
            <div className="absolute inset-x-0 bottom-0 z-10 flex justify-start px-4 pb-4 sm:px-5 sm:pb-5">
              <div className="flex gap-2 rounded-full border border-white/45 bg-white/84 px-3 py-2 backdrop-blur-sm">
                {campaigns.map((campaign, index) => (
                  <button
                    key={campaign.id}
                    type="button"
                    aria-label={`Mergi la slide-ul ${index + 1}`}
                    onClick={() => emblaApi?.scrollTo(index)}
                    className={cn(
                      "h-2.5 rounded-full transition-all",
                      selectedIndex === index
                        ? "w-10 bg-cinstit-brown"
                        : "w-2.5 bg-cinstit-brown/24 hover:bg-cinstit-brown/42",
                    )}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {variant === "primary" ? (
        <div className="section-wave -bottom-px text-[#f8f4e1]">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
            <path
              fill="currentColor"
              d="M0,60L48,60C96,60,192,60,288,71C384,82,480,104,576,109C672,114,768,102,864,88C960,74,1056,58,1152,50C1248,42,1344,42,1392,42L1440,42L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z"
            />
          </svg>
        </div>
      ) : null}
    </section>
  );
}
