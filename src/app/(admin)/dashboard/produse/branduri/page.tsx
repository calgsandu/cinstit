import { AdminBrandsClient, getAdminBrandsData } from "@/features/admin-products";

export default async function BrandsPage() {
  const brands = await getAdminBrandsData();

  return <AdminBrandsClient brands={brands} />;
}
