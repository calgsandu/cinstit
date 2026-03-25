import { Suspense } from "react";
import { getActiveHeroCampaigns, getStorefrontSettings } from "@/features/admin-campaigns/server";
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

export default function Hero() {
  return (
    <Suspense fallback={<HeroDefault />}>
      <HeroContent />
    </Suspense>
  );
}
