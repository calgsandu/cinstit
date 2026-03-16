import { and, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import {
  ProductContent,
  ProductNotFound,
  ProductRecommendations,
  type ProductView,
} from "@/features/catalog";
import { getVariantDetailsById } from "@/features/catalog/server";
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
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import type { HomeTopProduct } from "@/features/catalog";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const parseNumeric = (value: string | number) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeHexColor = (value?: string | null) => {
  const input = value?.trim();
  if (!input) return null;
  const withHash = input.startsWith("#") ? input : `#${input}`;
  const valid = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash);
  return valid ? withHash.toUpperCase() : null;
};

type VariantSelectorRow = {
  variantSlug: string;
  attributeName: string;
  attributeSlug: string;
  attributeType: "text" | "color" | "number" | "boolean";
  valueLabel: string;
  value: string;
};

const getPriceSnapshot = (
  prices: {
    tip: "standard" | "reducere" | "promo";
    valoare: string | number;
    validDin: string | null;
    validPana?: string | null;
    createdAt?: string | null;
  }[],
) => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activePrices = prices.filter((price) => {
    const start = new Date(price.validDin ?? 0).getTime();
    const end = price.validPana ? new Date(price.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  const sortedActive = [...activePrices].sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byStart =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const sortedAllByDate = [...prices].sort((left, right) => {
    const byStart =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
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

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;

  const [variantMeta] = await db
    .select({
      variantId: varianteProduse.id,
      variantSlug: varianteProduse.slug,
      productName: produse.nume,
      productDescription: produse.descriere,
      categorySlug: categorii.slug,
      subcategorySlug: subcategorii.slug,
      brandName: branduri.nume,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .leftJoin(categorii, eq(categorii.id, subcategorii.categorieId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .where(
      and(
        eq(varianteProduse.slug, slug),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
      ),
    )
    .limit(1);

  if (!variantMeta) {
    return <ProductNotFound />;
  }

  const [details, userId] = await Promise.all([
    getVariantDetailsById(variantMeta.variantId),
    getExistingEffectiveUserId(),
  ]);
  if (!details) {
    return <ProductNotFound />;
  }

  const wishlistSnapshot = userId
    ? await getWishlistSnapshot(userId)
    : { items: [] };
  const isWishlisted = wishlistSnapshot.items.some(
    (item) => item.variantId === variantMeta.variantId,
  );
  const wishlistedVariantIds = new Set(
    wishlistSnapshot.items.map((item) => item.variantId),
  );

  const variantImageRows = details.imagini ?? [];
  const parentProductImageRows =
    variantImageRows.length === 0
      ? await db
          .select({
            url: imaginiProduse.url,
            estePrincipala: imaginiProduse.estePrincipala,
          })
          .from(imaginiProduse)
          .innerJoin(
            varianteProduse,
            eq(varianteProduse.id, imaginiProduse.variantaProdusId),
          )
          .where(
            and(
              eq(varianteProduse.produsId, details.varianta.produsId),
              isNull(varianteProduse.deletedAt),
            ),
          )
          .orderBy(
            desc(imaginiProduse.estePrincipala),
            desc(imaginiProduse.createdAt),
          )
      : [];

  const imageRows = variantImageRows.length
    ? variantImageRows
    : parentProductImageRows;
  const galleryImages = imageRows
    .map((image) => image.url)
    .filter((url): url is string => Boolean(url?.trim()));
  const mainImage =
    imageRows.find((image) => image.estePrincipala && image.url)?.url ??
    galleryImages[0] ??
    "/logoresized.png";

  const priceSnapshot = getPriceSnapshot(
    details.preturi.map((price) => ({
      tip: price.tip,
      valoare: Number(price.valoare),
      validDin: price.validDin,
      validPana: price.validPana,
      createdAt: price.validDin,
    })),
  );

  const relatedVariantRows =
    variantMeta.categorySlug
      ? await db
          .select({
            id: varianteProduse.id,
            title: varianteProduse.nume,
            slug: varianteProduse.slug,
            isNew: varianteProduse.esteNou,
          })
          .from(varianteProduse)
          .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
          .innerJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
          .innerJoin(categorii, eq(categorii.id, subcategorii.categorieId))
          .where(
            and(
              eq(categorii.slug, variantMeta.categorySlug),
              ne(varianteProduse.id, variantMeta.variantId),
              isNull(varianteProduse.deletedAt),
              isNull(produse.deletedAt),
              varianteProduse.esteActiva,
            ),
          )
          .orderBy(desc(varianteProduse.esteTop), desc(varianteProduse.createdAt))
          .limit(12)
      : [];

  const relatedVariantIds = relatedVariantRows.map((item) => item.id);
  const [relatedImageRows, relatedPriceRows, relatedStockRows] =
    relatedVariantIds.length > 0
      ? await Promise.all([
          db
            .select({
              variantId: imaginiProduse.variantaProdusId,
              url: imaginiProduse.url,
            })
            .from(imaginiProduse)
            .where(inArray(imaginiProduse.variantaProdusId, relatedVariantIds))
            .orderBy(
              desc(imaginiProduse.estePrincipala),
              desc(imaginiProduse.createdAt),
            ),
          db
            .select({
              variantId: preturi.variantaProdusId,
              tip: preturi.tip,
              valoare: preturi.valoare,
              validDin: preturi.validDin,
              validPana: preturi.validPana,
              createdAt: preturi.createdAt,
            })
            .from(preturi)
            .where(inArray(preturi.variantaProdusId, relatedVariantIds)),
          db
            .select({
              variantId: administrareStock.variantaProdusId,
              stock: administrareStock.stocActual,
              createdAt: administrareStock.createdAt,
            })
            .from(administrareStock)
            .where(inArray(administrareStock.variantaProdusId, relatedVariantIds)),
        ])
      : [[], [], []];

  const relatedImageByVariant = new Map<number, string>();
  relatedImageRows.forEach((item) => {
    if (!relatedImageByVariant.has(item.variantId)) {
      relatedImageByVariant.set(item.variantId, item.url);
    }
  });

  const relatedPricesByVariant = new Map<number, typeof relatedPriceRows>();
  relatedPriceRows.forEach((item) => {
    const bucket = relatedPricesByVariant.get(item.variantId) ?? [];
    bucket.push(item);
    relatedPricesByVariant.set(item.variantId, bucket);
  });

  const latestRelatedStockByVariant = new Map<number, number>();
  relatedStockRows
    .sort(
      (left, right) =>
        new Date(right.createdAt ?? 0).getTime() -
        new Date(left.createdAt ?? 0).getTime(),
    )
    .forEach((item) => {
      if (!latestRelatedStockByVariant.has(item.variantId)) {
        latestRelatedStockByVariant.set(item.variantId, item.stock);
      }
    });

  const relatedProducts: HomeTopProduct[] = relatedVariantRows
    .filter((item) => (latestRelatedStockByVariant.get(item.id) ?? 0) > 0)
    .slice(0, 8)
    .map((item) => {
      const relatedPriceSnapshot = getPriceSnapshot(
        relatedPricesByVariant.get(item.id) ?? [],
      );
      return {
        id: String(item.id),
        title: item.title,
        price: relatedPriceSnapshot.price,
        oldPrice: relatedPriceSnapshot.oldPrice,
        image: relatedImageByVariant.get(item.id) ?? "/logoresized.png",
        isNew: Boolean(item.isNew),
        isDiscounted: relatedPriceSnapshot.isDiscounted,
        slug: item.slug,
        isWishlisted: wishlistedVariantIds.has(item.id),
      };
    });

  const productSelectorRows = await db
    .select({
      variantSlug: varianteProduse.slug,
      attributeName: atribute.nume,
      attributeSlug: atribute.slug,
      attributeType: atribute.tipValoare,
      valueLabel: valoriAtribute.eticheta,
      value: valoriAtribute.valoare,
    })
    .from(varianteProduse)
    .innerJoin(
      varianteProduseAtribute,
      eq(varianteProduseAtribute.variantaProdusId, varianteProduse.id),
    )
    .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
    .innerJoin(
      valoriAtribute,
      eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId),
    )
    .where(
      and(
        eq(varianteProduse.produsId, details.varianta.produsId),
        isNull(varianteProduse.deletedAt),
        isNull(atribute.deletedAt),
        isNull(valoriAtribute.deletedAt),
      ),
    );

  const selectorRows = productSelectorRows as VariantSelectorRow[];
  const variantAttributesMap = new Map<string, Map<string, VariantSelectorRow>>();
  const selectorValuesByAttribute = new Map<string, Set<string>>();

  for (const row of selectorRows) {
    const variantBucket = variantAttributesMap.get(row.variantSlug) ?? new Map();
    variantBucket.set(row.attributeSlug, row);
    variantAttributesMap.set(row.variantSlug, variantBucket);

    const valuesBucket =
      selectorValuesByAttribute.get(row.attributeSlug) ?? new Set<string>();
    valuesBucket.add(row.value);
    selectorValuesByAttribute.set(row.attributeSlug, valuesBucket);
  }

  const currentVariantAttributes =
    variantAttributesMap.get(variantMeta.variantSlug) ?? new Map();

  const selectorAttributes = Array.from(selectorValuesByAttribute.entries())
    .filter(([attributeSlug, values]) => {
      const attribute = selectorRows.find(
        (row) => row.attributeSlug === attributeSlug,
      );
      if (!attribute) return false;
      if (attribute.attributeType === "color") return true;
      return values.size > 1;
    })
    .map(([attributeSlug]) =>
      selectorRows.find((row) => row.attributeSlug === attributeSlug),
    )
    .filter((row): row is VariantSelectorRow => Boolean(row));

  const variantSelectors = selectorAttributes.map((attribute) => {
    const optionsMap = new Map<
      string,
      {
        label: string;
        value: string;
        variantSlug: string;
        isCurrent: boolean;
        hex?: string;
      }
    >();

    const distinctOptions = selectorRows.filter(
      (row) => row.attributeSlug === attribute.attributeSlug,
    );

    for (const optionRow of distinctOptions) {
      if (optionsMap.has(optionRow.value)) continue;

      const exactMatchVariant = Array.from(variantAttributesMap.entries()).find(
        ([, attributes]) => {
          const candidate = attributes.get(attribute.attributeSlug);
          if (!candidate || candidate.value !== optionRow.value) return false;

          for (const [selectedAttributeSlug, selectedAttribute] of currentVariantAttributes.entries()) {
            if (selectedAttributeSlug === attribute.attributeSlug) continue;
            const candidateAttribute = attributes.get(selectedAttributeSlug);
            if (!candidateAttribute || candidateAttribute.value !== selectedAttribute.value) {
              return false;
            }
          }

          return true;
        },
      );

      const fallbackVariant = variantAttributesMap.get(optionRow.variantSlug)
        ? optionRow.variantSlug
        : variantMeta.variantSlug;

      const hex = normalizeHexColor(optionRow.value);
      const shouldUseColor = optionRow.attributeType === "color" || Boolean(hex);

      optionsMap.set(optionRow.value, {
        label: optionRow.valueLabel,
        value: optionRow.value,
        variantSlug: exactMatchVariant?.[0] ?? fallbackVariant,
        isCurrent:
          (currentVariantAttributes.get(attribute.attributeSlug)?.value ?? "") ===
          optionRow.value,
        hex: shouldUseColor && hex ? hex : undefined,
      });
    }

    return {
      attributeName: attribute.attributeName,
      attributeSlug: attribute.attributeSlug,
      valueType: attribute.attributeType,
      options: Array.from(optionsMap.values()),
    };
  });

  const colorOptions = variantSelectors
    .find((group) => group.valueType === "color")
    ?.options.filter((option) => option.hex)
    .map((option) => ({
      hex: option.hex!,
      label: option.label,
      variantSlug: option.variantSlug,
      isCurrent: option.isCurrent,
    })) ?? [];

  const product: ProductView = {
    id: String(details.varianta.dbId),
    variantId: details.varianta.dbId,
    slug: variantMeta.variantSlug,
    title: details.varianta.nume,
    description: variantMeta.productDescription ?? undefined,
    price: String(priceSnapshot.price),
    oldPrice:
      typeof priceSnapshot.oldPrice === "number"
        ? String(priceSnapshot.oldPrice)
        : undefined,
    image: mainImage,
    images: galleryImages.length ? galleryImages : [mainImage],
    isNew: Boolean(details.varianta.esteNou),
    isDiscounted: priceSnapshot.isDiscounted,
    inStock: details.stoc.curent > 0,
    stockCount: details.stoc.curent,
    category: variantMeta.categorySlug ?? "",
    subcategory: variantMeta.subcategorySlug ?? "",
    brand: variantMeta.brandName ?? "",
    isWishlisted,
    colorOptions,
    variantSelectors,
    specifications: details.atribute.map((attribute) => ({
      label: attribute.atribut.nume,
      value: attribute.valoare.eticheta,
    })),
  };

  return (
    <main className="relative overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[2%] top-24 h-14 w-14 rounded-full border-[8px] border-cinstit-main/22 sm:h-16 sm:w-16 sm:border-[8px] lg:left-[5%] lg:top-28 lg:h-20 lg:w-20 lg:border-[10px]" />
      <div className="pointer-events-none absolute right-[4%] top-32 h-4 w-14 rounded-full bg-cinstit-red/22 sm:h-4 sm:w-16 md:right-[8%] md:top-36" />
      <div className="pointer-events-none absolute right-[9%] top-[15rem] h-4 w-4 rounded-full bg-cinstit-blue/28 sm:h-5 sm:w-5 md:right-[12%] md:top-[18rem]" />
      <div className="pattern-confetti pointer-events-none absolute left-[3%] top-[20rem] h-16 w-16 rounded-[1.25rem] opacity-55 sm:h-18 sm:w-18 md:h-20 md:w-20 lg:left-[8%] lg:top-[22rem] lg:h-24 lg:w-24 lg:rounded-[1.75rem]" />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute right-[1%] top-[21rem] h-8 w-18 text-cinstit-red/35 sm:h-8 sm:w-20 md:right-[4%] md:top-[24rem] md:h-10 md:w-24"
      >
        <path
          d="M12 48c20-26 42-26 64 0s44 26 64 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[6%] bottom-[18rem] h-10 w-10 text-cinstit-blue/55 sm:h-10 sm:w-10 md:left-[14%] md:bottom-[24rem] md:h-12 md:w-12"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>
      <div className="pattern-confetti pointer-events-none absolute right-[3%] bottom-[28rem] h-16 w-16 rounded-[1.25rem] opacity-55 sm:h-18 sm:w-18 md:right-[7%] md:bottom-[30rem] md:h-24 md:w-24 md:rounded-[1.75rem]" />
      <div className="pointer-events-none absolute left-[3%] bottom-[18rem] h-12 w-12 rounded-full border-[7px] border-cinstit-main/18 sm:h-12 sm:w-12 md:left-[7%] md:bottom-[20rem] md:h-16 md:w-16 md:border-[8px]" />
      <div className="pointer-events-none absolute right-[8%] bottom-[16rem] h-3 w-14 rounded-full bg-cinstit-red/22 sm:h-3 sm:w-14 lg:right-[14%] lg:bottom-[18rem] lg:w-18" />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute left-[3%] bottom-[8rem] h-8 w-18 text-cinstit-blue/34 sm:h-8 sm:w-20 md:left-[10%] md:bottom-[10rem] md:h-10 md:w-24"
      >
        <path
          d="M12 48c20-26 42-26 64 0s44 26 64 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <div className="site-container relative py-16 md:py-20">
        <ProductContent product={product} />
        <div className="mt-14 md:mt-18 xl:mt-24">
          <ProductRecommendations products={relatedProducts} />
        </div>
      </div>
    </main>
  );
}
