"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { HeroCampaign } from "@/features/admin-campaigns/types";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";

type SearchCampaignHeroProps = {
  campaign: HeroCampaign;
};

type CountdownSnapshot = {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  isExpired: boolean;
};

const imageBlurPlaceholder =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

const getCountdownSnapshot = (endsAt: string, now = Date.now()): CountdownSnapshot => {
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

export default function SearchCampaignHero({
  campaign,
}: SearchCampaignHeroProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const countdown = useMemo(
    () => (now === null ? null : getCountdownSnapshot(campaign.endsAt, now)),
    [campaign.endsAt, now],
  );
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

  const segments = useMemo(
    () =>
      countdown
        ? [
            { label: "Zile", value: countdown.days },
            { label: "Ore", value: countdown.hours },
            { label: "Min", value: countdown.minutes },
            { label: "Sec", value: countdown.seconds },
          ]
        : [
            { label: "Zile", value: "--" },
            { label: "Ore", value: "--" },
            { label: "Min", value: "--" },
            { label: "Sec", value: "--" },
          ],
    [countdown],
  );

  if (!desktopUrl && !mobileUrl) {
    return null;
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="space-y-2">
        <h1 className="font-anton text-[clamp(2.4rem,5vw,4.8rem)] leading-[0.95] text-cinstit-brown">
          {campaign.name}
        </h1>
      </div>

      <div className="overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-[#fff7df]">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1.55fr)_minmax(19rem,0.56fr)]">
          <div className="relative min-h-[20rem] overflow-hidden bg-cinstit-main/12 sm:min-h-[24rem] lg:min-h-[30rem]">
            {desktopUrl ? (
              <Image
                src={desktopImage?.src ?? desktopUrl}
                alt={campaign.name}
                fill
                sizes="(max-width: 1024px) 100vw, 65vw"
                placeholder="blur"
                blurDataURL={imageBlurPlaceholder}
                className="hidden object-cover md:block"
                unoptimized={desktopImage?.unoptimized ?? false}
              />
            ) : null}
            {mobileUrl ? (
              <Image
                src={mobileImage?.src ?? mobileUrl}
                alt={campaign.name}
                fill
                sizes="100vw"
                placeholder="blur"
                blurDataURL={imageBlurPlaceholder}
                className="object-cover md:hidden"
                unoptimized={mobileImage?.unoptimized ?? false}
              />
            ) : null}
            {!mobileUrl && desktopUrl ? (
              <Image
                src={desktopAsMobileImage?.src ?? desktopUrl}
                alt={campaign.name}
                fill
                sizes="100vw"
                placeholder="blur"
                blurDataURL={imageBlurPlaceholder}
                className="object-cover md:hidden"
                unoptimized={desktopAsMobileImage?.unoptimized ?? false}
              />
            ) : null}
            {!desktopUrl && mobileUrl ? (
              <Image
                src={mobileAsDesktopImage?.src ?? mobileUrl}
                alt={campaign.name}
                fill
                sizes="(max-width: 1024px) 100vw, 65vw"
                placeholder="blur"
                blurDataURL={imageBlurPlaceholder}
                className="hidden object-cover md:block"
                unoptimized={mobileAsDesktopImage?.unoptimized ?? false}
              />
            ) : null}
          </div>

          <div className="flex min-h-full bg-cinstit-secondary/88 px-5 py-6 sm:px-7 sm:py-8 lg:px-8">
            <div className="flex min-h-full w-full flex-col justify-center rounded-[1.6rem] border border-cinstit-brown/10 bg-cinstit-secondary/88 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
                <div>
                  <p className="text-[0.72rem] font-black uppercase tracking-[0.18em] text-cinstit-browndeschis/62">
                    Disponibilitate
                  </p>
                  <p className="mt-2 text-lg font-bold text-cinstit-brown">
                    {countdown?.isExpired ? "Campania s-a incheiat" : "Oferta mai este activa"}
                  </p>
                </div>
                <div className="rounded-full bg-cinstit-main px-4 py-2 text-sm font-bold text-cinstit-brown">
                  pana pe{" "}
                  {new Intl.DateTimeFormat("ro-RO", {
                    day: "2-digit",
                    month: "short",
                  }).format(new Date(campaign.endsAt))}
                </div>
              </div>

              {!countdown?.isExpired ? (
                <div className="mt-4 grid w-full max-w-[18rem] grid-cols-4 gap-2 self-center justify-center sm:max-w-[22rem] sm:gap-3">
                  {segments.map((segment) => (
                    <div
                      key={segment.label}
                      className="flex min-h-[3.35rem] w-full min-w-0 flex-col items-center justify-center rounded-[1rem] border border-cinstit-brown/8 bg-white px-2 py-2 text-center sm:min-h-[3.8rem] sm:rounded-[1.1rem] sm:px-2.5"
                    >
                      <div className="text-[1.08rem] font-black leading-none text-cinstit-brown sm:text-[1.32rem]">
                        {segment.value}
                      </div>
                      <div className="mt-1 text-[0.52rem] font-bold uppercase tracking-[0.14em] text-cinstit-browndeschis/70 sm:text-[0.62rem]">
                        {segment.label}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
