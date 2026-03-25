import {
  getAdminHeroCampaignsPageData,
  getStorefrontSettings,
  HeroCampaignsAdminClient,
} from "@/features/admin-campaigns";

export default async function AdminHeroCampaignsPage() {
  const [campaigns, settings] = await Promise.all([
    getAdminHeroCampaignsPageData(),
    getStorefrontSettings(),
  ]);

  return (
    <HeroCampaignsAdminClient
      campaigns={campaigns}
      showDefaultHero={settings.showDefaultHero}
    />
  );
}
