import { CategoriesProvider } from "@/features/categories/context/CategoriesContext";
import { CategoriesShell } from "@/features/categories/components/CategoriesShell";
import {
  mockAttributes,
  mockCategories,
} from "@/features/categories/mocks";

export default function CategoriesPage() {
  return (
    <CategoriesProvider
      initialCategories={mockCategories}
      initialAttributes={mockAttributes}
    >
      <CategoriesShell />
    </CategoriesProvider>
  );
}
