import {
  ProductsListClient,
  getProductsListPageData,
} from "@/features/admin-products";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";

type ProductsPageProps = {
  searchParams?: Promise<{
    page?: string;
    category?: string;
    subcategory?: string;
    brand?: string;
    q?: string;
  }>;
};

const toPositiveId = (value: string | undefined): number | undefined => {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const search = resolvedSearchParams.q?.trim() || undefined;

  const { items, pagination, categories, subcategories, brands } =
    await getProductsListPageData({
      page,
      pageSize: ADMIN_PAGE_SIZE,
      categoryId: toPositiveId(resolvedSearchParams.category),
      subcategoryId: toPositiveId(resolvedSearchParams.subcategory),
      brandId: toPositiveId(resolvedSearchParams.brand),
      search,
    });

  return (
    <ProductsListClient
      products={items}
      pagination={pagination}
      categories={categories}
      subcategories={subcategories}
      brands={brands}
      filters={{
        category: resolvedSearchParams.category ?? "",
        subcategory: resolvedSearchParams.subcategory ?? "",
        brand: resolvedSearchParams.brand ?? "",
        search: search ?? "",
      }}
    />
  );
}
