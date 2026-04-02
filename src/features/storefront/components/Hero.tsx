import { Suspense } from "react";
import { getActiveHeroCampaigns, getStorefrontSettings } from "@/features/admin-campaigns/server";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import HeroCampaignCarousel from "./HeroCampaignCarousel";
import HeroDefault from "./HeroDefault";

async function HeroContent() {
  const [campaigns, settings] = await Promise.all([
    getActiveHeroCampaigns(),
    getStorefrontSettings(),
  ]);

  if (campaigns.length > 0 && !settings.showDefaultHero) {
    return <HeroCampaignCarousel campaigns={campaigns} variant="primary" />;
  }

  if (campaigns.length > 0 && settings.showDefaultHero) {
    return (
      <>
        <HeroDefault />
        <HeroCampaignCarousel campaigns={campaigns} variant="secondary" />
      </>
    );
  }

  return <HeroDefault />;
}

function HeroLoadingFallback() {
  return (
    <section className="relative overflow-hidden bg-[#f8f4e1]">
      <div className="site-container flex min-h-[420px] items-center justify-center py-16 sm:min-h-[480px] md:min-h-[540px]">
        <LoadingSpinner className="h-12 w-12 border-[3px] border-cinstit-brown/20 border-t-cinstit-brown sm:h-14 sm:w-14" />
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

export default function Hero() {
  return (
    <Suspense fallback={<HeroLoadingFallback />}>
      <HeroContent />
    </Suspense>
  );
}
