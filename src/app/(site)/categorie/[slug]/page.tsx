import { cache } from "react";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import {
  CategoryPageClient,
  type CategoryAttributeDefinition,
  type CategoryBrandOption,
  type CategoryPageInitialData,
  type CategoryProductCard,
} from "@/features/catalog";
import { getWishlistSnapshot } from "@/features/commerce/server";
import { db } from "@/lib/db";
import {
  administrareStock,
  atribute,
  branduri,
  categorii,
  imaginiProduse,
  preturi,
  produse,
  subcategorii,
  subcategoriiAtribute,
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";
import { safeJsonLd } from "@/lib/utils/normalizers";
import { getPriceSnapshot } from "@/lib/utils/price";
import { defaultSocialImage } from "@/lib/site/organization-json-ld";

export const revalidate = 300;

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<{
    sub?: string;
  }>;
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

  const title = meta.metaTitle || `${meta.name} | Cinstit`;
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

const parseMaybeNumeric = (value?: string | null) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};


const getCategoryPageData = async (slug: string): Promise<CategoryPageInitialData | null> => {
  const [category] = await db
    .select({
      id: categorii.id,
      slug: categorii.slug,
      name: categorii.nume,
      deletedAt: categorii.deletedAt,
    })
    .from(categorii)
    .where(and(eq(categorii.slug, slug), isNull(categorii.deletedAt)))
    .limit(1);

  if (!category || category.deletedAt) {
    return null;
  }

  const subcategoryRows = await db
    .select({
      id: subcategorii.id,
      slug: subcategorii.slug,
      name: subcategorii.nume,
    })
    .from(subcategorii)
    .where(and(eq(subcategorii.categorieId, category.id), isNull(subcategorii.deletedAt)))
    .orderBy(subcategorii.nume);

  const subcategoryIds = subcategoryRows.map((row) => row.id);

  const subcategoryAttributeRows = subcategoryIds.length
    ? await db
        .select({
          subcategoryId: subcategoriiAtribute.subcategorieId,
          attributeId: subcategoriiAtribute.atributId,
        })
        .from(subcategoriiAtribute)
        .where(inArray(subcategoriiAtribute.subcategorieId, subcategoryIds))
    : [];

  const linkedAttributeIds = Array.from(new Set(subcategoryAttributeRows.map((row) => row.attributeId)));

  const variantRows = await db
    .select({
      id: varianteProduse.id,
      slug: varianteProduse.slug,
      name: varianteProduse.nume,
      isNew: varianteProduse.esteNou,
      isTop: varianteProduse.esteTop,
      createdAt: varianteProduse.createdAt,
      subcategorySlug: subcategorii.slug,
      brandName: branduri.nume,
      brandLogoUrl: branduri.logoUrl,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .leftJoin(categorii, eq(categorii.id, produse.categorieId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .where(
      and(
        eq(categorii.id, category.id),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        isNull(subcategorii.deletedAt),
        isNull(categorii.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    )
    .orderBy(desc(varianteProduse.createdAt));

  const variantIds = variantRows.map((row) => row.id);

  const [imageRows, priceRows, stockRows, variantAttributeRows, attributeRows, attributeValueRows] = await Promise.all([
    variantIds.length
      ? db
          .select({
            variantId: imaginiProduse.variantaProdusId,
            url: imaginiProduse.url,
          })
          .from(imaginiProduse)
          .where(inArray(imaginiProduse.variantaProdusId, variantIds))
          .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt))
      : Promise.resolve([]),
    variantIds.length
      ? db
          .select({
            variantId: preturi.variantaProdusId,
            tip: preturi.tip,
            valoare: preturi.valoare,
            validDin: preturi.validDin,
            validPana: preturi.validPana,
            createdAt: preturi.createdAt,
          })
          .from(preturi)
          .where(inArray(preturi.variantaProdusId, variantIds))
      : Promise.resolve([]),
    variantIds.length
      ? db
          .selectDistinctOn([administrareStock.variantaProdusId], {
            variantId: administrareStock.variantaProdusId,
            stock: administrareStock.stocActual,
          })
          .from(administrareStock)
          .where(inArray(administrareStock.variantaProdusId, variantIds))
          .orderBy(administrareStock.variantaProdusId, desc(administrareStock.createdAt))
      : Promise.resolve([]),
    variantIds.length
      ? db
          .select({
            variantId: varianteProduseAtribute.variantaProdusId,
            attributeId: atribute.id,
            attributeName: atribute.nume,
            attributeSlug: atribute.slug,
            valueType: atribute.tipValoare,
            valueId: valoriAtribute.id,
            valueLabel: valoriAtribute.eticheta,
            value: valoriAtribute.valoare,
            valueSlug: valoriAtribute.slug,
          })
          .from(varianteProduseAtribute)
          .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
          .innerJoin(valoriAtribute, eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId))
          .where(
            and(
              inArray(varianteProduseAtribute.variantaProdusId, variantIds),
              isNull(atribute.deletedAt),
              isNull(valoriAtribute.deletedAt),
              eq(atribute.esteFiltrabil, true),
            ),
          )
      : Promise.resolve([]),
    linkedAttributeIds.length
      ? db
          .select({
            id: atribute.id,
            name: atribute.nume,
            slug: atribute.slug,
            valueType: atribute.tipValoare,
          })
          .from(atribute)
          .where(
            and(
              inArray(atribute.id, linkedAttributeIds),
              isNull(atribute.deletedAt),
              eq(atribute.esteFiltrabil, true),
            ),
          )
      : Promise.resolve([]),
    linkedAttributeIds.length
      ? db
          .select({
            id: valoriAtribute.id,
            attributeId: valoriAtribute.atributId,
            label: valoriAtribute.eticheta,
            value: valoriAtribute.valoare,
            slug: valoriAtribute.slug,
          })
          .from(valoriAtribute)
          .where(
            and(
              inArray(valoriAtribute.atributId, linkedAttributeIds),
              isNull(valoriAtribute.deletedAt),
            ),
          )
      : Promise.resolve([]),
  ]);

  const mainImageByVariant = new Map<number, string>();
  imageRows.forEach((row) => {
    if (!mainImageByVariant.has(row.variantId)) {
      mainImageByVariant.set(row.variantId, row.url);
    }
  });

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((row) => {
    const bucket = pricesByVariant.get(row.variantId) ?? [];
    bucket.push(row);
    pricesByVariant.set(row.variantId, bucket);
  });

  const latestStockByVariant = new Map<number, number>();
  stockRows.forEach((row) => {
    latestStockByVariant.set(row.variantId, row.stock);
  });

  const attributesByVariant = new Map<
    number,
    CategoryProductCard["attributes"]
  >();
  variantAttributeRows.forEach((row) => {
    const bucket = attributesByVariant.get(row.variantId) ?? [];
    bucket.push({
      attributeId: String(row.attributeId),
      valueId: String(row.valueId),
      valueType: row.valueType,
      numericValue: row.valueType === "number" ? parseMaybeNumeric(row.value) : undefined,
    });
    attributesByVariant.set(row.variantId, bucket);
  });

  const products: CategoryProductCard[] = variantRows.map((row) => {
    const priceSnapshot = getPriceSnapshot(pricesByVariant.get(row.id) ?? []);
    return {
      id: String(row.id),
      title: row.name,
      price: priceSnapshot.price,
      oldPrice: priceSnapshot.oldPrice,
      image: mainImageByVariant.get(row.id) ?? "/logoresized.png",
      isNew: Boolean(row.isNew),
      isDiscounted: priceSnapshot.isDiscounted,
      inStock: (latestStockByVariant.get(row.id) ?? 0) > 0,
      slug: row.slug,
      isTop: Boolean(row.isTop),
      createdAt: row.createdAt ?? undefined,
      brand: row.brandName ?? "Fara brand",
      subcategorySlug: row.subcategorySlug,
      attributes: attributesByVariant.get(row.id) ?? [],
    };
  });

  // Show in-stock products first, then out-of-stock. Stable sort keeps the
  // existing newest-first order within each group.
  products.sort((a, b) => Number(b.inStock) - Number(a.inStock));

  const brandMap = new Map<string, CategoryBrandOption>();
  variantRows.forEach((row) => {
    const brandName = row.brandName?.trim();
    if (!brandName) return;
    if (!brandMap.has(brandName)) {
      brandMap.set(brandName, {
        name: brandName,
        logoUrl: row.brandLogoUrl,
      });
    }
  });
  const brands = [...brandMap.values()].sort((a, b) => a.name.localeCompare(b.name));

  const priceValues = products.map((product) => product.price).filter((value) => Number.isFinite(value));
  const minPrice = priceValues.length > 0 ? Math.max(0, Math.floor(Math.min(...priceValues))) : 0;
  const maxPrice = priceValues.length > 0 ? Math.max(minPrice, Math.ceil(Math.max(...priceValues))) : 1000;

  const valueCountByAttributeValue = new Map<string, number>();
  variantAttributeRows.forEach((row) => {
    const key = `${row.attributeId}:${row.valueId}`;
    valueCountByAttributeValue.set(key, (valueCountByAttributeValue.get(key) ?? 0) + 1);
  });

  const numberRangesByAttribute = new Map<string, { min: number; max: number }>();
  variantAttributeRows.forEach((row) => {
    if (row.valueType !== "number") return;
    const numericValue = parseMaybeNumeric(row.value);
    if (typeof numericValue !== "number") return;

    const key = String(row.attributeId);
    const previous = numberRangesByAttribute.get(key);
    if (!previous) {
      numberRangesByAttribute.set(key, { min: numericValue, max: numericValue });
      return;
    }
    numberRangesByAttribute.set(key, {
      min: Math.min(previous.min, numericValue),
      max: Math.max(previous.max, numericValue),
    });
  });

  const valuesByAttribute = new Map<string, CategoryAttributeDefinition["values"]>();
  attributeValueRows.forEach((row) => {
    const key = String(row.attributeId);
    const bucket = valuesByAttribute.get(key) ?? [];
    bucket.push({
      id: String(row.id),
      label: row.label,
      value: row.value,
      slug: row.slug,
      count: valueCountByAttributeValue.get(`${row.attributeId}:${row.id}`) ?? 0,
    });
    valuesByAttribute.set(key, bucket);
  });

  const attributes: CategoryAttributeDefinition[] = attributeRows
    .map((row) => {
      const attributeId = String(row.id);
      return {
        id: attributeId,
        name: row.name,
        slug: row.slug,
        valueType: row.valueType,
        values: (valuesByAttribute.get(attributeId) ?? []).sort((a, b) =>
          a.label.localeCompare(b.label),
        ),
        range: numberRangesByAttribute.get(attributeId),
      };
    })
    .filter((attribute) => {
      if (attribute.valueType === "number") {
        return Boolean(attribute.range);
      }
      return attribute.values.length > 0;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const attributesBySubcategory: Record<string, string[]> = {};
  subcategoryRows.forEach((subcategory) => {
    attributesBySubcategory[subcategory.slug] = [];
  });
  subcategoryAttributeRows.forEach((row) => {
    const subcategorySlug = subcategoryRows.find((subcategory) => subcategory.id === row.subcategoryId)?.slug;
    if (!subcategorySlug) return;
    if (!attributesBySubcategory[subcategorySlug]) {
      attributesBySubcategory[subcategorySlug] = [];
    }
    attributesBySubcategory[subcategorySlug].push(String(row.attributeId));
  });

  return {
    category: {
      slug: category.slug,
      label: category.name,
      subcategories: subcategoryRows.map((subcategory) => ({
        slug: subcategory.slug,
        label: subcategory.name,
      })),
    },
    products,
    brands,
    minPrice,
    maxPrice,
    attributes,
    attributesBySubcategory,
  };
};

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const selectedSubcategorySlug = resolvedSearchParams.sub?.trim() || undefined;
  const [data, userId] = await Promise.all([
    getCategoryPageData(slug),
    getExistingEffectiveUserId(),
  ]);

  if (!data) {
    return (
      <div className="min-h-screen bg-cinstit-main">
        <div className="container mx-auto px-6 py-20 text-center">
          <h1 className="text-4xl font-bold text-cinstit-brown mb-4">Categorie negasita</h1>
          <p className="text-cinstit-browndeschis">Categoria cautata nu exista sau nu este activa.</p>
        </div>
      </div>
    );
  }

  const hasSelectedSubcategory = Boolean(
    selectedSubcategorySlug &&
      data.category.subcategories.some(
        (subcategory) => subcategory.slug === selectedSubcategorySlug,
      ),
  );

  const wishlistSnapshot = userId
    ? await getWishlistSnapshot(userId)
    : { items: [] };
  const wishlistedVariantIds = new Set(wishlistSnapshot.items.map((item) => item.variantId));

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
      <CategoryPageClient
        data={{
          ...data,
          products: data.products.map((product) => ({
            ...product,
            isWishlisted: wishlistedVariantIds.has(Number(product.id)),
          })),
          fixedSubcategorySlug: hasSelectedSubcategory
            ? selectedSubcategorySlug
            : undefined,
        }}
      />
    </>
  );
}
