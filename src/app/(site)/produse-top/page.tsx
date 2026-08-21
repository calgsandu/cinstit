import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Produse Top | Cinstit",
  description: "Cele mai populare produse din magazinul Cinstit. Descoperă selecția noastră de top cu prețuri corecte și livrare rapidă în Moldova.",
  alternates: { canonical: "/produse-top" },
  openGraph: {
    title: "Produse Top | Cinstit",
    description: "Cele mai populare produse din magazinul Cinstit.",
    url: "/produse-top",
    type: "website",
  },
};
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
  imaginiProduse,
  preturi,
  produse,
  subcategorii,
  subcategoriiAtribute,
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";

type PageProps = {
  searchParams?: Promise<{
    sub?: string;
  }>;
};

const parseNumeric = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const parseMaybeNumeric = (value?: string | null) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const getPriceSnapshot = (
  variantPrices: {
    tip: "standard" | "reducere" | "promo";
    valoare: string | number;
    validDin: string | null;
    validPana: string | null;
    createdAt: string | null;
  }[],
) => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activePrices = variantPrices.filter((item) => {
    const start = new Date(item.validDin ?? 0).getTime();
    const end = item.validPana ? new Date(item.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  const sortedActive = [...activePrices].sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byStart = new Date(right.validDin ?? 0).getTime() - new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const sortedAllByDate = [...variantPrices].sort((left, right) => {
    const byStart = new Date(right.validDin ?? 0).getTime() - new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const current = sortedActive[0];
  const standard = sortedAllByDate.find((price) => price.tip === "standard");
  const price = current ? parseNumeric(current.valoare) : 0;
  const standardPrice = standard ? parseNumeric(standard.valoare) : undefined;
  const isDiscounted = Boolean(current && current.tip !== "standard");

  return {
    price,
    oldPrice: isDiscounted && typeof standardPrice === "number" ? standardPrice : undefined,
    isDiscounted,
  };
};

const getTopProductsListingData = async (): Promise<CategoryPageInitialData> => {
  const variantRows = await db
    .select({
      id: varianteProduse.id,
      slug: varianteProduse.slug,
      name: varianteProduse.nume,
      isNew: varianteProduse.esteNou,
      isTop: varianteProduse.esteTop,
      createdAt: varianteProduse.createdAt,
      subcategoryId: subcategorii.id,
      subcategorySlug: subcategorii.slug,
      brandName: branduri.nume,
      brandLogoUrl: branduri.logoUrl,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        isNull(subcategorii.deletedAt),
        eq(varianteProduse.esteActiva, true),
        eq(varianteProduse.esteTop, true),
      ),
    )
    .orderBy(desc(varianteProduse.createdAt));

  // Filtrele laterale descriu doar produsele de pe pagina asta, deci pornim de
  // la subcategoriile care chiar au produse top. Inainte trimiteam toate cele
  // ~386 de subcategorii cu toate valorile lor de atribut (HTML de megaocteti).
  const subcategoryIds = Array.from(
    new Set(
      variantRows
        .map((row) => row.subcategoryId)
        .filter((id): id is number => typeof id === "number"),
    ),
  );

  const subcategoryRows = subcategoryIds.length
    ? await db
        .select({
          id: subcategorii.id,
          slug: subcategorii.slug,
          name: subcategorii.nume,
        })
        .from(subcategorii)
        .where(
          and(
            inArray(subcategorii.id, subcategoryIds),
            isNull(subcategorii.deletedAt),
          ),
        )
        .orderBy(subcategorii.nume)
    : [];

  const subcategoryAttributeRows = subcategoryIds.length
    ? await db
        .select({
          subcategoryId: subcategoriiAtribute.subcategorieId,
          attributeId: subcategoriiAtribute.atributId,
        })
        .from(subcategoriiAtribute)
        .where(inArray(subcategoriiAtribute.subcategorieId, subcategoryIds))
    : [];

  const linkedAttributeIds = Array.from(
    new Set(subcategoryAttributeRows.map((row) => row.attributeId)),
  );

  const variantIds = variantRows.map((row) => row.id);

  const [imageRows, priceRows, stockRows, variantAttributeRows, attributeRows, attributeValueRows] =
    await Promise.all([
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
            .select({
              variantId: administrareStock.variantaProdusId,
              stock: administrareStock.stocActual,
              createdAt: administrareStock.createdAt,
            })
            .from(administrareStock)
            .where(inArray(administrareStock.variantaProdusId, variantIds))
        : Promise.resolve([]),
      variantIds.length
        ? db
            .select({
              variantId: varianteProduseAtribute.variantaProdusId,
              attributeId: atribute.id,
              valueType: atribute.tipValoare,
              valueId: valoriAtribute.id,
              value: valoriAtribute.valoare,
            })
            .from(varianteProduseAtribute)
            .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
            .innerJoin(
              valoriAtribute,
              eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId),
            )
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
  [...stockRows]
    .sort(
      (left, right) =>
        new Date(right.createdAt ?? 0).getTime() -
        new Date(left.createdAt ?? 0).getTime(),
    )
    .forEach((row) => {
      if (!latestStockByVariant.has(row.variantId)) {
        latestStockByVariant.set(row.variantId, row.stock);
      }
    });

  const attributesByVariant = new Map<number, CategoryProductCard["attributes"]>();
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

  const products: CategoryProductCard[] = variantRows
    .filter((row) => (latestStockByVariant.get(row.id) ?? 0) > 0)
    .map((row) => {
      const priceSnapshot = getPriceSnapshot(pricesByVariant.get(row.id) ?? []);
      return {
        id: String(row.id),
        title: row.name,
        price: priceSnapshot.price,
        oldPrice: priceSnapshot.oldPrice,
        image: mainImageByVariant.get(row.id) ?? "/logoresized.png",
        isNew: Boolean(row.isNew),
        isDiscounted: priceSnapshot.isDiscounted,
        slug: row.slug,
        isTop: Boolean(row.isTop),
        createdAt: row.createdAt ?? undefined,
        brand: row.brandName ?? "Fara brand",
        subcategorySlug: row.subcategorySlug,
        attributes: attributesByVariant.get(row.id) ?? [],
      };
    });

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

  const priceValues = products
    .map((product) => product.price)
    .filter((value) => Number.isFinite(value));
  const minPrice = priceValues.length > 0 ? Math.max(0, Math.floor(Math.min(...priceValues))) : 0;
  const maxPrice =
    priceValues.length > 0 ? Math.max(minPrice, Math.ceil(Math.max(...priceValues))) : 1000;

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
    // O valoare pe care n-o are niciun produs din listare da filtru gol, deci nu
    // are ce cauta in HTML: erau ~3.000 de valori trimise pentru 6 produse top.
    const count = valueCountByAttributeValue.get(`${row.attributeId}:${row.id}`) ?? 0;
    if (count === 0) return;
    const key = String(row.attributeId);
    const bucket = valuesByAttribute.get(key) ?? [];
    bucket.push({
      id: String(row.id),
      label: row.label,
      value: row.value,
      slug: row.slug,
      count,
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
      if (attribute.valueType === "number") return Boolean(attribute.range);
      return attribute.values.length > 0;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const attributesBySubcategory: Record<string, string[]> = {};
  subcategoryRows.forEach((subcategory) => {
    attributesBySubcategory[subcategory.slug] = [];
  });
  subcategoryAttributeRows.forEach((row) => {
    const subcategorySlug = subcategoryRows.find(
      (subcategory) => subcategory.id === row.subcategoryId,
    )?.slug;
    if (!subcategorySlug) return;
    attributesBySubcategory[subcategorySlug].push(String(row.attributeId));
  });

  return {
    category: {
      slug: "produse-top",
      label: "Produse top",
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

// Listarea nu depinde de utilizator (wishlist-ul se aplica dupa), iar ruta e
// dinamica din cauza nonce-ului CSP din layout, deci fara asta fiecare hit de
// crawler refacea ~10 query-uri.
const getTopProductsListingDataCached = unstable_cache(
  getTopProductsListingData,
  ["storefront-top-products-listing"],
  { tags: [STOREFRONT_HOME_CACHE_TAG], revalidate: 300 },
);

export default async function TopProductsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const selectedSubcategorySlug = resolvedSearchParams.sub?.trim() || undefined;

  const [data, userId] = await Promise.all([
    getTopProductsListingDataCached(),
    getExistingEffectiveUserId(),
  ]);

  const hasSelectedSubcategory = Boolean(
    selectedSubcategorySlug &&
      data.category.subcategories.some(
        (subcategory) => subcategory.slug === selectedSubcategorySlug,
      ),
  );

  const wishlistSnapshot = userId ? await getWishlistSnapshot(userId) : { items: [] };
  const wishlistedVariantIds = new Set(
    wishlistSnapshot.items.map((item) => item.variantId),
  );

  return (
    <CategoryPageClient
      data={{
        ...data,
        products: data.products.map((product) => ({
          ...product,
          isWishlisted: wishlistedVariantIds.has(Number(product.id)),
        })),
        fixedSubcategorySlug: hasSelectedSubcategory ? selectedSubcategorySlug : undefined,
      }}
      initialFilters={{ onlyTop: true }}
    />
  );
}
