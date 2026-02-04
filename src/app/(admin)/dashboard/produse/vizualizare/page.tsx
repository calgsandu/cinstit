import { mockProducts } from "@/features/products/mocks";
import { ProductsListClient } from "@/features/products/components/ProductsListClient";

export default function ProductsPage() {
  return <ProductsListClient products={mockProducts} />;
}
