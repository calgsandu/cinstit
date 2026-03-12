import { Suspense } from "react";
import {
  AddProductWizardClient,
  getAddProductWizardData,
} from "@/features/admin-products";
import { AdminRouteLoading } from "@/components/admin/AdminRouteLoading";

export const dynamic = "force-dynamic";

async function AddProductWizardSection() {
  const data = await getAddProductWizardData();
  return <AddProductWizardClient data={data} />;
}

export default function AddProductPage() {
  return (
    <Suspense fallback={<AdminRouteLoading />}>
      <AddProductWizardSection />
    </Suspense>
  );
}
