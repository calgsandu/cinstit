import { mockProducts } from "@/components/admin/products/mocks";
import { ProductsListClient } from "@/components/admin/products/components/ProductsListClient";

export default function ProductsPage() {
  return <ProductsListClient products={mockProducts} />;
}
