import { ProductsListClient } from "@/components/admin/products/components/ProductsListClient";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";
import { getProductsListPageData } from "@/lib/services/products";

type ProductsPageProps = {
  searchParams?: Promise<{ page?: string }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const { items, pagination } = await getProductsListPageData({
    page,
    pageSize: ADMIN_PAGE_SIZE,
  });

  return <ProductsListClient products={items} pagination={pagination} />;
}
