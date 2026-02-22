import { CategoriesProvider } from "@/context/admin/CategoriesContext";
import { CategoriesShell } from "@/components/admin/categories/components/CategoriesShell";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";
import { getCategoriesPageDataPaginated } from "@/lib/services/categories";

type CategoriesPageProps = {
  searchParams?: Promise<{ page?: string }>;
};

export default async function CategoriesPage({ searchParams }: CategoriesPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const { categories, attributes, pagination } =
    await getCategoriesPageDataPaginated({
      page,
      pageSize: ADMIN_PAGE_SIZE,
    });

  return (
    <CategoriesProvider
      initialCategories={categories}
      initialAttributes={attributes}
    >
      <CategoriesShell pagination={pagination} />
    </CategoriesProvider>
  );
}
