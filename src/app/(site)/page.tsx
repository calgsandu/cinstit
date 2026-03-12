import { Categories, ProductsTop } from "@/features/catalog/server";
import { Hero, Newsletter } from "@/features/storefront";

export default async function Home() {
  return (
    <main className="overflow-hidden">
      <Hero />
      <ProductsTop />
      <Categories />
      <Newsletter />
    </main>
  );
}
