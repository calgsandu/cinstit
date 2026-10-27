import { cache, Suspense } from "react";
import { and, eq, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CategoryPageClient, CategoryPageLoadingSkeleton } from "@/features/catalog";
import {
  THIN_LISTING_MIN_PRODUCTS,
  buildCategoryQueryHref,
  parseCategoryQueryState,
  type CategoryQueryState,
  type CategorySearchParams,
} from "@/features/catalog/category-query-state";
import { getCategoryPageData } from "@/features/catalog/server";
import { db } from "@/lib/db";
import { categorii, subcategorii } from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";
import { safeJsonLd } from "@/lib/utils/normalizers";
import { defaultSocialImage } from "@/lib/site/organization-json-ld";

const getMeta = cache(async (slug: string, sub: string | undefined) => {
  const [category] = await db
    .select({
      id: categorii.id,
      name: categorii.nume,
      metaTitle: categorii.metaTitle,
      metaDescription: categorii.metaDescription,
    })
    .from(categorii)
    .where(and(eq(categorii.slug, slug), isNull(categorii.deletedAt)))
    .limit(1);
  if (!category) return null;
  if (!sub) return { category, subcategory: null };

  const [subcategory] = await db
    .select({
      name: subcategorii.nume,
      metaTitle: subcategorii.metaTitle,
      metaDescription: subcategorii.metaDescription,
    })
    .from(subcategorii)
    .where(
      and(
        eq(subcategorii.categorieId, category.id),
        eq(subcategorii.slug, sub),
        isNull(subcategorii.deletedAt),
      ),
    )
    .limit(1);
  return subcategory ? { category, subcategory } : null;
});

// generateMetadata si pagina cer aceeasi listare; cheia string face ca
// cache() sa o ruleze o singura data pe request.
const getListing = cache(
  async (slug: string, sub: string | undefined, searchKey: string) => {
    const query = parseCategoryQueryState(JSON.parse(searchKey));
    const effectiveQuery: CategoryQueryState = sub
      ? { ...query, subcategories: [sub] }
      : query;
    const data = await getCategoryPageData(slug, effectiveQuery);
    return { query, data };
  },
);

const hasActiveFilters = (query: CategoryQueryState) =>
  query.sort !== "recommended" ||
  query.brands.length > 0 ||
  query.onlyNew ||
  query.onlyTop ||
  query.onlyDiscounted ||
  query.minPrice != null ||
  query.maxPrice != null ||
  Object.keys(query.attributeValues).length > 0 ||
  Object.keys(query.attributeRanges).length > 0;

type RouteArgs = {
  slug: string;
  sub?: string;
  searchParams: CategorySearchParams;
};

// Tot ce poate da 404/308 se decide inainte de primul <Suspense>: dupa el
// raspunsul a pornit deja cu 200 (de aceea ruta nu mai are loading.tsx).
// Verificarile sunt interogari mici; listarea grea ramane in Suspense, cu
// exceptia paginilor >1, unde doar ea stie daca pagina exista.
const resolveStatus = async ({ slug, sub, searchParams }: RouteArgs) => {
  const meta = await getMeta(slug, sub);
  if (!meta) notFound();

  const query = parseCategoryQueryState(searchParams);
  // Vechiul filtru `?sub=x` are acum pagina proprie.
  if (!sub && query.subcategories.length === 1 && (await getMeta(slug, query.subcategories[0]))) {
    permanentRedirect(buildCategoryQueryHref(slug, query));
  }

  if (query.page > 1) {
    const { data } = await getListing(slug, sub, JSON.stringify(searchParams));
    const totalPages = data?.serverListing?.totalPages ?? 1;
    if (query.page > totalPages) notFound();
  }

  return { meta, query };
};

const basePath = (slug: string, sub?: string) =>
  sub ? `/categorie/${slug}/${sub}` : `/categorie/${slug}`;

export async function buildCategoryMetadata(args: RouteArgs): Promise<Metadata> {
  const { meta, query } = await resolveStatus(args);
  const { slug, sub, searchParams } = args;
  const { data } = await getListing(slug, sub, JSON.stringify(searchParams));
  if (!data) notFound();
  const entity = meta.subcategory ?? meta.category;
  const name = entity.name;
  const page = query.page;
  const total = data.serverListing?.totalProducts ?? data.products.length;
  const path = basePath(slug, sub);
  const canonical = page > 1 ? `${path}?page=${page}` : path;

  // Layout-ul aplica deja template-ul `%s | Cinstit`.
  // Un metaTitle egal cu numele (cazul multor categorii) nu adauga nimic.
  const baseTitle =
    entity.metaTitle && entity.metaTitle !== name
      ? entity.metaTitle
      : `${name} – prețuri în Chișinău, livrare în Moldova`;
  const title = page > 1 ? `${name} – pagina ${page}` : baseTitle;
  const description =
    entity.metaDescription ||
    `Cumpără ${name.toLowerCase()} la Cinstit: ${total} ${
      total === 1 ? "produs" : "produse"
    }, prețuri în lei, livrare în toată Moldova, retur 14 zile.`;
  const thin = !hasActiveFilters(query) && total < THIN_LISTING_MIN_PRODUCTS;

  return {
    title,
    description,
    alternates: { canonical },
    ...(thin ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: companyProfile.siteName,
      locale: "ro_RO",
      images: [{ url: defaultSocialImage, width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultSocialImage],
    },
  };
}

async function CategoryListing({ slug, sub, searchParams }: RouteArgs) {
  const { data } = await getListing(slug, sub, JSON.stringify(searchParams));
  if (!data) notFound();
  return (
    <CategoryPageClient
      key={basePath(slug, sub)}
      data={sub ? { ...data, fixedSubcategorySlug: sub } : data}
    />
  );
}

export async function CategoryRoute(args: RouteArgs) {
  const { meta } = await resolveStatus(args);
  const { slug, sub } = args;
  const site = companyProfile.websiteUrl;

  const breadcrumbJsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Acasă", item: site },
      {
        "@type": "ListItem",
        position: 2,
        name: meta.category.name,
        item: `${site}/categorie/${slug}`,
      },
      ...(meta.subcategory
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: meta.subcategory.name,
              item: `${site}/categorie/${slug}/${sub}`,
            },
          ]
        : []),
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }} />
      <Suspense fallback={<CategoryPageLoadingSkeleton />}>
        <CategoryListing {...args} />
      </Suspense>
    </>
  );
}
