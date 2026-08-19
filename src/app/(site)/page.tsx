import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CategoriesSectionFallback,
  ProductsTopSectionFallback,
} from "@/features/catalog";
import { Categories, CategoryShowcases, ProductsTop } from "@/features/catalog/server";
import { GameTeaser, Hero, HomeTrustStrip, Newsletter } from "@/features/storefront";
import { companyProfile } from "@/lib/site/compliance";
import {
  defaultSiteDescription,
  defaultSocialImage,
} from "@/lib/site/organization-json-ld";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `${companyProfile.siteName} | Magazin online pentru casa, familie si business`,
  description: defaultSiteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${companyProfile.siteName} | Magazin online pentru casa, familie si business`,
    description: defaultSiteDescription,
    url: "/",
    type: "website",
    siteName: companyProfile.siteName,
    locale: "ro_RO",
    images: [
      {
        url: defaultSocialImage,
        width: 1200,
        height: 630,
        alt: companyProfile.siteName,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${companyProfile.siteName} | Magazin online pentru casa, familie si business`,
    description: defaultSiteDescription,
    images: [defaultSocialImage],
  },
};

export default async function Home() {
  return (
    <main className="overflow-hidden">
      <Hero />
      <Suspense fallback={<ProductsTopSectionFallback />}>
        <ProductsTop />
      </Suspense>
      <Suspense fallback={null}>
        <CategoryShowcases />
      </Suspense>
      <Suspense fallback={<CategoriesSectionFallback />}>
        <Categories />
      </Suspense>
      <HomeTrustStrip />
      <GameTeaser />
      <Newsletter />
    </main>
  );
}
