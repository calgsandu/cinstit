import {
  attributes,
  brands,
  categories,
  existingProducts,
  subcategories,
} from "@/features/products/mocks";
import { AddProductWizardClient } from "@/features/products/add/components/AddProductWizardClient";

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
