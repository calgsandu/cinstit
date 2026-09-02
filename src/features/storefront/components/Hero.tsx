import { getHeroBundleCached } from "../server/cached-home";
import HeroCampaignCarousel from "./HeroCampaignCarousel";
import HeroDefault from "./HeroDefault";

// Awaited rather than suspended: the hero carries the <h1>, and behind a
// Suspense boundary it streamed in a hidden div at the end of the document,
// leaving a spinner where the page's only heading should be. The bundle is
// cached, so blocking on it costs a cache read.
export default async function Hero() {
  const { campaigns, settings } = await getHeroBundleCached();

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
