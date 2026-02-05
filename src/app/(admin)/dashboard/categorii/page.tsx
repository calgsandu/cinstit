import { CategoriesProvider } from "@/context/admin/CategoriesContext";
import { CategoriesShell } from "@/components/admin/categories/components/CategoriesShell";
import {
  mockAttributes,
  mockCategories,
} from "@/components/admin/categories/mocks";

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
