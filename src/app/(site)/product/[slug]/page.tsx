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

  const wishlistSnapshot = userId ? await getWishlistSnapshot(userId) : { items: [] };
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
    <div className="min-h-screen bg-cinstit-main">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-5 sm:py-8 md:py-10">
        <div className="bg-cinstit-secondary rounded-[28px] sm:rounded-[34px] p-4 sm:p-6 md:p-8 lg:p-9 max-w-8xl mx-auto border border-cinstit-browndeschis/50 shadow-[0_8px_30px_rgba(78,31,0,0.08)]">
          <ProductContent product={product} />
        </div>
      </div>
    </div>
  );
}
