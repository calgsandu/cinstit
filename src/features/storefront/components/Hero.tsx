import { getActiveHeroCampaigns } from "@/features/admin-campaigns/server";
import HeroCampaignCarousel from "./HeroCampaignCarousel";
import HeroDefault from "./HeroDefault";

export default async function Hero() {
  const campaigns = await getActiveHeroCampaigns();

  if (campaigns.length === 0) {
    return <HeroDefault />;
  }

  return (
    <>
      <HeroDefault />
      <HeroCampaignCarousel campaigns={campaigns} variant="secondary" />
    </>
  );
}
