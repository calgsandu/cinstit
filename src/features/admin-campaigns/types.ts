export type HeroCampaignStatus =
  | "programata"
  | "activa"
  | "expirata"
  | "dezactivata";

export type HeroCampaign = {
  id: string;
  name: string;
  href: string | null;
  desktopImageUrl: string | null;
  mobileImageUrl: string | null;
  startsAt: string;
  endsAt: string;
  sortOrder: number;
  isEnabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: string | null;
  status: HeroCampaignStatus;
};
