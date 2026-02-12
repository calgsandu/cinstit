import { AddProductWizardClient } from "@/components/admin/products/add/components/AddProductWizardClient";
import { getAddProductWizardData } from "@/lib/services/products";

export default async function AddProductPage() {
  const data = await getAddProductWizardData();
  return <AddProductWizardClient data={data} />;
}
