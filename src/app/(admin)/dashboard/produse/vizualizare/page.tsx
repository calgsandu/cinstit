import {
  ProductsListClient,
  getProductsListPageData,
} from "@/features/admin-products";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";

type ProductsPageProps = {
  searchParams?: Promise<{ page?: string }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const { items, pagination, categories, subcategories } = await getProductsListPageData({
    page,
    pageSize: ADMIN_PAGE_SIZE,
  });

  return (
    <ProductsListClient
      products={items}
      pagination={pagination}
      categories={categories}
      subcategories={subcategories}
    />
  );
}
