import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  dorinte,
  dorinteItems,
  imaginiProduse,
  preturi,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import {
  cleanupExpiredGuestCommerceState,
  touchGuestWishlistActivity,
} from "@/features/commerce/server/guest-commerce-cleanup";

export type WishlistItemView = {
  variantId: number;
  slug: string;
  title: string;
  image: string;
  price: number;
  oldPrice?: number;
  isNew: boolean;
  isDiscounted: boolean;
};

export type WishlistSnapshot = {
  items: WishlistItemView[];
};

const parseNumeric = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getPriceSnapshot = (
  prices: {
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

  const activePrices = prices.filter((item) => {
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

  const sortedAll = [...prices].sort((left, right) => {
    const byStart = new Date(right.validDin ?? 0).getTime() - new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const current = sortedActive[0];
  const standard = sortedAll.find((item) => item.tip === "standard");
  const price = current ? parseNumeric(current.valoare) : 0;
  const standardPrice = standard ? parseNumeric(standard.valoare) : undefined;
  const isDiscounted = Boolean(current && current.tip !== "standard");

  return {
    price,
    oldPrice: isDiscounted && typeof standardPrice === "number" ? standardPrice : undefined,
    isDiscounted,
  };
};

const getOrCreateWishlistId = async (userId: string) => {
  await cleanupExpiredGuestCommerceState();

  const [existing] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, userId))
    .limit(1);

  if (existing) {
    await touchGuestWishlistActivity(userId);
    return existing.id;
  }

  const [created] = await db
    .insert(dorinte)
    .values({ userId })
    .onConflictDoNothing()
    .returning({ id: dorinte.id });

  if (created) return created.id;

  const [retried] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, userId))
    .limit(1);

  if (!retried) {
    throw new Error("Nu s-a putut initializa lista de favorite.");
  }

  await touchGuestWishlistActivity(userId);
  return retried.id;
};

export const getWishlistSnapshot = async (userId: string): Promise<WishlistSnapshot> => {
  await cleanupExpiredGuestCommerceState();

  const [wishlistRow] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, userId))
    .limit(1);

  if (!wishlistRow) {
    return { items: [] };
  }

  await touchGuestWishlistActivity(userId);

  const itemRows = await db
    .select({
      variantId: dorinteItems.variantaProdusId,
      slug: varianteProduse.slug,
      title: varianteProduse.nume,
      isNew: varianteProduse.esteNou,
    })
    .from(dorinteItems)
    .innerJoin(varianteProduse, eq(varianteProduse.id, dorinteItems.variantaProdusId))
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        eq(dorinteItems.dorinteId, wishlistRow.id),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    );

  if (itemRows.length === 0) {
    return { items: [] };
  }

  const variantIds = itemRows.map((item) => item.variantId);
  const [priceRows, imageRows] = await Promise.all([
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
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, variantIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
  ]);

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((row) => {
    const bucket = pricesByVariant.get(row.variantId) ?? [];
    bucket.push(row);
    pricesByVariant.set(row.variantId, bucket);
  });

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((row) => {
    if (!imageByVariant.has(row.variantId)) {
      imageByVariant.set(row.variantId, row.url);
    }
  });

  return {
    items: itemRows.map((item) => {
      const snapshot = getPriceSnapshot(pricesByVariant.get(item.variantId) ?? []);
      return {
        variantId: item.variantId,
        slug: item.slug,
        title: item.title,
        image: imageByVariant.get(item.variantId) ?? "/logoresized.png",
        price: snapshot.price,
        oldPrice: snapshot.oldPrice,
        isNew: Boolean(item.isNew),
        isDiscounted: snapshot.isDiscounted,
      } satisfies WishlistItemView;
    }),
  };
};

export const removeWishlistItem = async (
  userId: string,
  variantId: number,
): Promise<WishlistSnapshot> => {
  const [wishlistRow] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, userId))
    .limit(1);

  if (!wishlistRow) {
    return { items: [] };
  }

  await db
    .delete(dorinteItems)
    .where(
      and(
        eq(dorinteItems.dorinteId, wishlistRow.id),
        eq(dorinteItems.variantaProdusId, variantId),
      ),
    );

  await db
    .update(dorinte)
    .set({ updatedAt: sql`now()` })
    .where(eq(dorinte.id, wishlistRow.id));

  return getWishlistSnapshot(userId);
};

export const clearWishlist = async (userId: string): Promise<WishlistSnapshot> => {
  const [wishlistRow] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, userId))
    .limit(1);

  if (!wishlistRow) {
    return { items: [] };
  }

  await db.delete(dorinteItems).where(eq(dorinteItems.dorinteId, wishlistRow.id));
  await db
    .update(dorinte)
    .set({ updatedAt: sql`now()` })
    .where(eq(dorinte.id, wishlistRow.id));
  return { items: [] };
};

export const addWishlistItem = async (
  userId: string,
  variantId: number,
): Promise<WishlistSnapshot> => {
  const wishlistId = await getOrCreateWishlistId(userId);

  await db
    .insert(dorinteItems)
    .values({ dorinteId: wishlistId, variantaProdusId: variantId })
    .onConflictDoNothing();

  await db
    .update(dorinte)
    .set({ updatedAt: sql`now()` })
    .where(eq(dorinte.id, wishlistId));

  return getWishlistSnapshot(userId);
};
