import { Suspense } from "react";
import { AddProductWizardClient } from "@/components/admin/products/add/components/AddProductWizardClient";
import { AdminRouteLoading } from "@/components/admin/AdminRouteLoading";
import { getAddProductWizardData } from "@/lib/services/products";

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
