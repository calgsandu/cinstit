import { Suspense } from "react";
import { getActiveHeroCampaigns } from "@/features/admin-campaigns/server";
import HeroCampaignCarousel from "./HeroCampaignCarousel";
import HeroDefault from "./HeroDefault";

async function HeroCampaigns() {
  const campaigns = await getActiveHeroCampaigns();

  if (campaigns.length === 0) {
    return null;
  }

  return <HeroCampaignCarousel campaigns={campaigns} variant="secondary" />;
}

export default function Hero() {
  return (
    <>
      <HeroDefault />
      <Suspense fallback={null}>
        <HeroCampaigns />
      </Suspense>
    </>
  );
}
