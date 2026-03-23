import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CategoriesSectionFallback,
  ProductsTopSectionFallback,
} from "@/features/catalog";
import { Categories, ProductsTop } from "@/features/catalog/server";
import { Hero, HomeTrustStrip, Newsletter } from "@/features/storefront";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    type: "website",
  },
};

export default async function Home() {
  return (
    <main className="overflow-hidden">
      <Hero />
      <Suspense fallback={<ProductsTopSectionFallback />}>
        <ProductsTop />
      </Suspense>
      <HomeTrustStrip />
      <Suspense fallback={<CategoriesSectionFallback />}>
        <Categories />
      </Suspense>
      <Newsletter />
    </main>
  );
}
