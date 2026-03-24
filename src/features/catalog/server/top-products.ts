import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  imaginiProduse,
  preturi,
  produse,
  varianteProduse,
} from "@/lib/db/schema";

export type TopProduct = {
  id: string;
  title: string;
  description?: string | null;
  price: number;
  oldPrice?: number;
  image: string;
  isNew: boolean;
  isDiscounted: boolean;
  slug: string;
};

const parseNumeric = (value: string | number) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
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

  const sortedActive = activePrices.sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byValidFrom =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byValidFrom !== 0) return byValidFrom;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const sortedAllByDate = [...variantPrices].sort((left, right) => {
    const byValidFrom =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byValidFrom !== 0) return byValidFrom;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const current = sortedActive[0];
  const standard = sortedAllByDate.find((item) => item.tip === "standard");
  const currentValue = current ? parseNumeric(current.valoare) : 0;
  const standardValue = standard ? parseNumeric(standard.valoare) : undefined;
  const isDiscounted = Boolean(current && current.tip !== "standard");

  return {
    price: currentValue,
    oldPrice:
      isDiscounted && typeof standardValue === "number" ? standardValue : undefined,
    isDiscounted,
  };
};

export const getTopProducts = async (limit = 12): Promise<TopProduct[]> => {
  const normalizedLimit = Math.max(1, Math.min(12, Math.trunc(limit)));

  const variantRows = await db
    .select({
      id: varianteProduse.id,
      title: varianteProduse.nume,
      slug: varianteProduse.slug,
      isNew: varianteProduse.esteNou,
      description: produse.descriere,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        varianteProduse.esteActiva,
        varianteProduse.esteTop,
      ),
    )
    .orderBy(desc(varianteProduse.createdAt))
    .limit(normalizedLimit);

  if (variantRows.length === 0) return [];

  const variantIds = variantRows.map((item) => item.id);
  const [imageRows, priceRows, stockRows] = await Promise.all([
    db
      .select({
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, variantIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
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
      .where(inArray(preturi.variantaProdusId, variantIds)),
    db
      .select({
        variantId: administrareStock.variantaProdusId,
        stock: administrareStock.stocActual,
        createdAt: administrareStock.createdAt,
      })
      .from(administrareStock)
      .where(inArray(administrareStock.variantaProdusId, variantIds)),
  ]);

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((item) => {
    if (!imageByVariant.has(item.variantId)) {
      imageByVariant.set(item.variantId, item.url);
    }
  });

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((item) => {
    const bucket = pricesByVariant.get(item.variantId) ?? [];
    bucket.push(item);
    pricesByVariant.set(item.variantId, bucket);
  });

  const latestStockByVariant = new Map<number, number>();
  stockRows
    .sort(
      (left, right) =>
        new Date(right.createdAt ?? 0).getTime() -
        new Date(left.createdAt ?? 0).getTime(),
    )
    .forEach((item) => {
      if (!latestStockByVariant.has(item.variantId)) {
        latestStockByVariant.set(item.variantId, item.stock);
      }
    });

  return variantRows
    .filter((item) => (latestStockByVariant.get(item.id) ?? 0) > 0)
    .map((item) => {
      const priceSnapshot = getPriceSnapshot(pricesByVariant.get(item.id) ?? []);
      return {
        id: String(item.id),
        title: item.title,
        description: item.description,
        price: priceSnapshot.price,
        oldPrice: priceSnapshot.oldPrice,
        image: imageByVariant.get(item.id) ?? "/logoresized.png",
        isNew: Boolean(item.isNew),
        isDiscounted: priceSnapshot.isDiscounted,
        slug: item.slug,
      };
    });
};
