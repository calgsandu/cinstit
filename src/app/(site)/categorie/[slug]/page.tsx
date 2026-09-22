import { cache } from "react";
import { and, eq, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import { CategoryPageClient } from "@/features/catalog";
import {
  parseCategoryQueryState,
  type CategorySearchParams,
} from "@/features/catalog/category-query-state";
import { getCategoryPageData } from "@/features/catalog/server";
import { db } from "@/lib/db";
import { categorii } from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";
import { safeJsonLd } from "@/lib/utils/normalizers";
import { defaultSocialImage } from "@/lib/site/organization-json-ld";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<CategorySearchParams>;
};

const getCategoryMeta = cache(async (slug: string) => {
  const [row] = await db
    .select({
      name: categorii.nume,
      metaTitle: categorii.metaTitle,
      metaDescription: categorii.metaDescription,
    })
    .from(categorii)
    .where(and(eq(categorii.slug, slug), isNull(categorii.deletedAt)))
    .limit(1);
  return row ?? null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const meta = await getCategoryMeta(slug);
  if (!meta) return {};

  // Layout-ul aplica deja template-ul `%s | Cinstit`; adaugarea manuala a
  // sufixului producea „Categorie | Cinstit | Cinstit".
  const title = meta.metaTitle || meta.name;
  const description =
    meta.metaDescription ||
    `Descoperă produse din categoria ${meta.name} la Cinstit. Prețuri corecte și livrare rapidă în Moldova.`;

  return {
    title,
    description,
    alternates: { canonical: `/categorie/${slug}` },
    openGraph: {
      title,
      description,
      url: `/categorie/${slug}`,
      type: "website",
      siteName: companyProfile.siteName,
      locale: "ro_RO",
      images: [
        {
          url: defaultSocialImage,
          width: 1200,
          height: 630,
          alt: meta.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultSocialImage],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ?? Promise.resolve({}),
  ]);
  const query = parseCategoryQueryState(resolvedSearchParams);
  const data = await getCategoryPageData(slug, query);

  if (!data) {
    return (
      <div className="min-h-screen bg-cinstit-main">
        <div className="container mx-auto px-6 py-20 text-center">
          <h1 className="mb-4 text-4xl font-bold text-cinstit-brown">Categorie negasita</h1>
          <p className="text-cinstit-browndeschis">
            Categoria cautata nu exista sau nu este activa.
          </p>
        </div>
      </div>
    );
  }

  const breadcrumbJsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Acasă", item: companyProfile.websiteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: data.category.label,
        item: `${companyProfile.websiteUrl}/categorie/${slug}`,
      },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }} />
      <CategoryPageClient key={JSON.stringify(query)} data={data} />
    </>
  );
}
