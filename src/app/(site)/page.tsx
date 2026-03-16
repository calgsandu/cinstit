import { Suspense } from "react";
import {
  CategoriesSectionFallback,
  ProductsTopSectionFallback,
} from "@/features/catalog";
import { Categories, ProductsTop } from "@/features/catalog/server";
import { Hero, Newsletter } from "@/features/storefront";

export default async function Home() {
  return (
    <main className="overflow-hidden">
      <Hero />
      <Suspense fallback={<ProductsTopSectionFallback />}>
        <ProductsTop />
      </Suspense>
      <Suspense fallback={<CategoriesSectionFallback />}>
        <Categories />
      </Suspense>
      <Newsletter />
    </main>
  );
}
