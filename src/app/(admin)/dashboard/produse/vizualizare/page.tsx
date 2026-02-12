import { ProductsListClient } from "@/components/admin/products/components/ProductsListClient";
import { getProductsListData } from "@/lib/services/products";

export default async function ProductsPage() {
  const products = await getProductsListData();
  return <ProductsListClient products={products} />;
}
