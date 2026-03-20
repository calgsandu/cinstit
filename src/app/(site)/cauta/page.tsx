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

type SearchPageProps = {
  searchParams?: Promise<{
    q?: string;
    campanie?: string;
  }>;
};

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = resolvedSearchParams.q?.trim() ?? "";
  const campaignId = resolvedSearchParams.campanie?.trim() ?? "";
  const campaign = campaignId ? await getHeroCampaignById(campaignId) : null;

  if (query.length < 2) {
    return {
      title: "Cautare produse",
      description: "Cauta rapid produse si vezi toate rezultatele relevante.",
    };
  }

  return {
    title: campaign?.name ?? `Rezultate pentru ${query}`,
    description: campaign
      ? `Vezi selectia de produse pentru campania ${campaign.name}.`
      : `Vezi toate produsele gasite pentru cautarea ${query}.`,
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = resolvedSearchParams.q?.trim() ?? "";
  const campaignId = resolvedSearchParams.campanie?.trim() ?? "";
  const campaign = campaignId ? await getHeroCampaignById(campaignId) : null;

  const items = query.length >= 2 ? await searchProductSuggestions(query, 48) : [];

  const products: CategoryProductCard[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    price: item.price,
    oldPrice: item.oldPrice,
    image: item.image,
    isNew: item.isNew,
    isDiscounted: item.isDiscounted,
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
        kicker: campaign ? "Campanie promotionala" : "Rezultate pentru cautare",
        title: campaign ? campaign.name : query.length >= 2 ? `Rezultate pentru "${query}"` : "Cautare produse",
        titleClassName: query.length >= 2 ? "whitespace-nowrap" : "",
        description:
          campaign
            ? "Descopera produsele din promotia selectata si filtreaza rapid selectia care apartine acestei campanii."
            : query.length >= 2
            ? "Descopera produsele relevante pentru cautarea ta si foloseste filtrele existente pentru a ajunge mai rapid la ce te intereseaza."
            : "Scrie produsul dorit in bara de cautare, apoi apasa Enter pentru a vedea toate rezultatele intr-o pagina dedicata.",
        selectionLabel: "Rezultate disponibile",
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
