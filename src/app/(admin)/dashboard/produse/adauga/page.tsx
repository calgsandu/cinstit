import { SuspenseSection } from "@/components/admin/SuspenseSection";
import {
  AddProductWizardClient,
  AddProductWizardLoading,
} from "@/components/admin/products/add/components/AddProductWizardClient";
import { getAddProductWizardData } from "@/lib/services/products";

async function AddProductWizardSection() {
  const data = await getAddProductWizardData();
  return <AddProductWizardClient data={data} />;
}

export default function AddProductPage() {
  return (
    <SuspenseSection fallback={<AddProductWizardLoading />}>
      <AddProductWizardSection />
    </SuspenseSection>
  );
}
