import {
  attributes,
  brands,
  categories,
  existingProducts,
  subcategories,
} from "@/components/admin/products/mocks";
import { AddProductWizardClient } from "@/components/admin/products/add/components/AddProductWizardClient";

export default function AddProductPage() {
  return (
    <AddProductWizardClient
      data={{
        existingProducts,
        categories,
        subcategories,
        brands,
        attributes,
      }}
    />
  );
}
