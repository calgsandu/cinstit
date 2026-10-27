import type { Metadata } from "next";
import {
  CategoryPageClient,
  SearchCampaignHero,
  type CategoryBrandOption,
  type CategoryPageInitialData,
  type CategoryProductCard,
} from "@/features/catalog";
import { getHeroCampaignById } from "@/features/admin-campaigns/server";
import { searchProductSuggestions } from "@/features/catalog/server";
import { companyProfile } from "@/lib/site/compliance";
import {
  defaultSocialImage,
} from "@/lib/site/organization-json-ld";

type SearchPageProps = {
  searchParams?: Promise<{
    q?: string;
    campanie?: string;
  }>;
};

const buildSearchCanonical = (query: string, campaignId: string) => {
  if (!query) return "/cauta";

  const params = new URLSearchParams({ q: query });
  if (campaignId) {
    params.set("campanie", campaignId);
  }

  return `/cauta?${params.toString()}`;
};

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = resolvedSearchParams.q?.trim() ?? "";
  const campaignId = resolvedSearchParams.campanie?.trim() ?? "";
  const campaign = campaignId ? await getHeroCampaignById(campaignId) : null;
  const title =
    campaign?.name ??
    (query.length >= 2 ? `Rezultate pentru ${query}` : "Cautare produse");
  const description = campaign
    ? `Vezi selectia de produse pentru campania ${campaign.name}.`
    : query.length >= 2
    ? `Vezi toate produsele gasite pentru cautarea ${query}.`
    : "Cauta rapid produse si vezi toate rezultatele relevante.";
  const canonical = buildSearchCanonical(query, campaignId);

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    // Rezultatele de cautare sunt pagini subtiri cu orice query; subcategoriile
    // le acopera intentia. Fara Disallow in robots.txt, altfel noindex nu se vede.
    robots: { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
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
      title,
      description,
      images: [defaultSocialImage],
    },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = resolvedSearchParams.q?.trim() ?? "";
  const campaignId = resolvedSearchParams.campanie?.trim() ?? "";
  const campaign = campaignId ? await getHeroCampaignById(campaignId) : null;

  const items = query.length >= 2 ? await searchProductSuggestions(query, 120) : [];

  const products: CategoryProductCard[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    price: item.price,
    oldPrice: item.oldPrice,
    image: item.image,
    isNew: item.isNew,
    isDiscounted: item.isDiscounted,
    inStock: item.inStock,
    slug: item.slug,
    isTop: false,
    brand: item.brand,
    subcategorySlug: item.subcategory,
    attributes: [],
  }));

  const brands: CategoryBrandOption[] = Array.from(
    items.reduce((map, item) => {
      const name = item.brand.trim();
      if (!name || map.has(name)) return map;
      map.set(name, { name, logoUrl: null });
      return map;
    }, new Map<string, CategoryBrandOption>()),
  ).map(([, value]) => value);

  const prices = products.map((product) => product.price);
  const data: CategoryPageInitialData = {
    category: {
      slug: "cauta",
      label: "Cautare",
      subcategories: [],
    },
    products,
    brands,
    minPrice: prices.length > 0 ? Math.min(...prices) : 0,
    maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
    attributes: [],
    attributesBySubcategory: {},
  };

  return (
    <CategoryPageClient
      data={data}
      headerContent={{
        breadcrumbItems: campaign
          ? [
              { label: "Acasa", href: "/" },
              { label: "Campanii" },
              { label: campaign.name },
            ]
          : [
              { label: "Acasa", href: "/" },
              { label: "Cautare" },
            ],
        title: campaign ? campaign.name : query.length >= 2 ? `Rezultate pentru "${query}"` : "Cautare produse",
        titleClassName: query.length >= 2 ? "break-words" : "",
        description:
          campaign
            ? "Descopera produsele din promotia selectata si filtreaza rapid selectia care apartine acestei campanii."
            : query.length >= 2
            ? "Descopera produsele relevante pentru cautarea ta si foloseste filtrele existente pentru a ajunge mai rapid la ce te intereseaza."
            : "Scrie produsul dorit in bara de cautare, apoi apasa Enter pentru a vedea toate rezultatele intr-o pagina dedicata.",
        resultsCountLabel: "produse gasite",
        showBrandStrip: false,
        heroContent: campaign ? <SearchCampaignHero campaign={campaign} /> : undefined,
        emptyTitle:
          query.length >= 2
            ? `Nu am gasit produse pentru ${query}`
            : "Nu exista inca o cautare activa",
      }}
    />
  );
}
