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
const imageBlurPlaceholder =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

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
}: {
  campaign: HeroCampaign;
  priority?: boolean;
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

  const content = (
    <div className="relative h-full w-full overflow-hidden rounded-[2rem] bg-cinstit-secondary">
      {desktopUrl ? (
        <Image
          src={desktopImage?.src ?? desktopUrl}
          alt={campaign.name}
          fill
          sizes="100vw"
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
          sizes="100vw"
          priority={priority}
          placeholder="blur"
          blurDataURL={imageBlurPlaceholder}
          className="hidden object-cover object-center md:block"
          unoptimized={mobileAsDesktopImage?.unoptimized ?? false}
        />
      ) : null}
    </div>
  );

  const campaignHref = getCampaignHref(campaign);

  if (!campaignHref) {
    return content;
  }

  const isExternal = /^https?:\/\//i.test(campaignHref);

  return (
    <Link
      href={campaignHref}
      className="block h-full w-full"
      {...(isExternal ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {content}
    </Link>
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
  const activeCampaign = campaigns[selectedIndex] ?? campaigns[0];
  const activeCampaignHref = activeCampaign ? getCampaignHref(activeCampaign) : null;
  const activeCampaignHrefIsExternal =
    activeCampaignHref ? /^https?:\/\//i.test(activeCampaignHref) : false;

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
        {variant === "primary" ? (
          <div className="mb-6 flex flex-col gap-5 md:mb-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-4 text-left">
              <h2 className="font-anton text-[clamp(2rem,4.2vw,3.25rem)] leading-[0.95] tracking-[0.01em] text-cinstit-brown [text-wrap:balance]">
                Campanii active
              </h2>
              <p className="section-copy max-w-[38rem]">
                Oferte selectate, produse promovate și reduceri active într-un singur loc.
              </p>
            </div>
            {activeCampaignHref ? (
              <Link
                href={activeCampaignHref}
                className="inline-flex w-full shrink-0 items-center justify-center rounded-full border border-cinstit-brown/15 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown shadow-[0_14px_30px_-24px_rgba(78,31,0,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-[0_22px_40px_-22px_rgba(78,31,0,0.42)] md:w-auto"
                {...(activeCampaignHrefIsExternal ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                Vezi campania
              </Link>
            ) : (
              <span className="inline-flex w-fit shrink-0 items-center justify-center rounded-full bg-cinstit-main/55 px-4 py-2 text-sm font-bold text-cinstit-brown">
                Campanie activă
              </span>
            )}
          </div>
        ) : null}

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
                    <div
                      className={cn(
                        "relative aspect-[4/5] min-h-[32rem] md:min-h-0 md:aspect-[16/9]",
                        variant === "secondary" && "min-h-[22rem]",
                      )}
                    >
                      <CampaignSlide campaign={campaign} priority={index === 0} />
                    </div>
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
