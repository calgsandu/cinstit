import {
  CategoriesProvider,
  CategoriesShell,
  getCategoriesPageDataPaginated,
} from "@/features/admin-categories";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";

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
      pagination={pagination}
    >
      <CategoriesShell pagination={pagination} />
    </CategoriesProvider>
  );
}
