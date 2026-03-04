import { and, desc, eq, isNull } from "drizzle-orm";
import ProductContent from "@/components/ProductContent";
import ProductNotFound from "@/components/ProductNotFound";
import type { ProductView } from "@/components/product-types";
import { db } from "@/lib/db";
import {
  atribute,
  branduri,
  categorii,
  imaginiProduse,
  produse,
  subcategorii,
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import { getVariantDetailsById } from "@/lib/services/products";
import { getWishlistSnapshot } from "@/lib/services/wishlist";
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

const getPriceSnapshot = (
  prices: {
    tip: "standard" | "reducere" | "promo";
    valoare: number;
    validDin: string;
    validPana?: string;
    createdAt?: string;
  }[],
) => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activePrices = prices.filter((price) => {
    const start = new Date(price.validDin).getTime();
    const end = price.validPana ? new Date(price.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  const sortedActive = [...activePrices].sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byStart = new Date(right.validDin).getTime() - new Date(left.validDin).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin).getTime() -
      new Date(left.createdAt ?? left.validDin).getTime()
    );
  });

  const sortedAllByDate = [...prices].sort((left, right) => {
    const byStart = new Date(right.validDin).getTime() - new Date(left.validDin).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin).getTime() -
      new Date(left.createdAt ?? left.validDin).getTime()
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

  const productColorRows = await db
    .select({
      variantSlug: varianteProduse.slug,
      attributeType: atribute.tipValoare,
      colorLabel: valoriAtribute.eticheta,
      colorValue: valoriAtribute.valoare,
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

  const colorOptionsMap = new Map<
    string,
    {
      hex: string;
      label: string;
      variantSlug: string;
      isCurrent: boolean;
    }
  >();

  for (const row of productColorRows) {
    const hex = normalizeHexColor(row.colorValue);
    const shouldInclude = row.attributeType === "color" || Boolean(hex);
    if (!shouldInclude || !hex) continue;

    const key = `${row.variantSlug}-${hex}`;
    if (colorOptionsMap.has(key)) continue;

    colorOptionsMap.set(key, {
      hex,
      label: row.colorLabel,
      variantSlug: row.variantSlug,
      isCurrent: row.variantSlug === variantMeta.variantSlug,
    });
  }

  const colorOptions = Array.from(colorOptionsMap.values());

  const product: ProductView = {
    id: String(details.varianta.dbId),
    variantId: details.varianta.dbId,
    slug: variantMeta.variantSlug,
    title: variantMeta.productName ?? details.varianta.nume,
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
    specifications: details.atribute.map((attribute) => ({
      label: attribute.atribut.nume,
      value: attribute.valoare.valoare,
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
      </div>
    </main>
  );
}
