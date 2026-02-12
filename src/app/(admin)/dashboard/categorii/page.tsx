import { CategoriesProvider } from "@/context/admin/CategoriesContext";
import { CategoriesShell } from "@/components/admin/categories/components/CategoriesShell";
import { getCategoriesPageData } from "@/lib/services/categories";

export default async function CategoriesPage() {
  const { categories, attributes } = await getCategoriesPageData();

  return (
    <CategoriesProvider
      initialCategories={categories}
      initialAttributes={attributes}
    >
      <CategoriesShell />
    </CategoriesProvider>
  );
}
