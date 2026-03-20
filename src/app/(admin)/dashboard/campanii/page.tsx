import {
  getAdminHeroCampaignsPageData,
  HeroCampaignsAdminClient,
} from "@/features/admin-campaigns";

export default async function AdminHeroCampaignsPage() {
  const campaigns = await getAdminHeroCampaignsPageData();

  return <HeroCampaignsAdminClient campaigns={campaigns} />;
}
