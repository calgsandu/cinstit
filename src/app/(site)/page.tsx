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

// Lead with the bare brand: "cinstit" is the query people actually type. The
// root layout template appends "| Cinstit", so this title is set absolute to
// stop the brand printing twice.
const HOME_TITLE = "Cinstit | Magazin online în Moldova";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: defaultSiteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    title: HOME_TITLE,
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
    title: HOME_TITLE,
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
      <HomeTrustStrip />
      <Suspense fallback={<CategoriesSectionFallback />}>
        <Categories />
      </Suspense>
      <GameTeaser />
      <Newsletter />
    </main>
  );
}
