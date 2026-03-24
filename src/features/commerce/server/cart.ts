import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  cosuri,
  imaginiProduse,
  itemeCos,
  preturi,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import {
  cleanupExpiredGuestCommerceState,
  touchGuestCartActivity,
} from "@/features/commerce/server/guest-commerce-cleanup";

export type CartItemView = {
  variantId: number;
  slug: string;
  title: string;
  description?: string | null;
  image: string;
  price: number;
  quantity: number;
  lineTotal: number;
  inStock: boolean;
};

export type CartSnapshot = {
  items: CartItemView[];
  subtotal: number;
  totalQuantity: number;
};

const parseNumeric = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getActivePriceValue = (
  priceRows: {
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

  const active = priceRows.filter((row) => {
    const start = new Date(row.validDin ?? 0).getTime();
    const end = row.validPana ? new Date(row.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  active.sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byStart =
      new Date(right.validDin ?? 0).getTime() - new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  return active[0] ? parseNumeric(active[0].valoare) : 0;
};

const getOrCreateCartId = async (userId: string) => {
  await cleanupExpiredGuestCommerceState();

  const [existing] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, userId))
    .limit(1);

  if (existing) {
    await touchGuestCartActivity(userId);
    return existing.id;
  }

  const [created] = await db
    .insert(cosuri)
    .values({ userId })
    .onConflictDoNothing()
    .returning({ id: cosuri.id });

  if (created) return created.id;

  const [retried] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, userId))
    .limit(1);

  if (!retried) {
    throw new Error("Nu s-a putut initializa cosul.");
  }

  await touchGuestCartActivity(userId);
  return retried.id;
};

export const getCartSnapshot = async (userId: string): Promise<CartSnapshot> => {
  await cleanupExpiredGuestCommerceState();

  const [cartRow] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, userId))
    .limit(1);

  if (!cartRow) {
    return { items: [], subtotal: 0, totalQuantity: 0 };
  }

  await touchGuestCartActivity(userId);

  const itemRows = await db
    .select({
      variantId: itemeCos.variantaProdusId,
      quantity: itemeCos.cantitate,
      variantName: varianteProduse.nume,
      variantSlug: varianteProduse.slug,
      description: produse.descriere,
    })
    .from(itemeCos)
    .innerJoin(varianteProduse, eq(varianteProduse.id, itemeCos.variantaProdusId))
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        eq(itemeCos.cosId, cartRow.id),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    );

  if (itemRows.length === 0) {
    return { items: [], subtotal: 0, totalQuantity: 0 };
  }

  const variantIds = itemRows.map((row) => row.variantId);
  const [priceRows, imageRows, stockRows] = await Promise.all([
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
    db
      .select({
        variantId: administrareStock.variantaProdusId,
        stock: administrareStock.stocActual,
        createdAt: administrareStock.createdAt,
      })
      .from(administrareStock)
      .where(inArray(administrareStock.variantaProdusId, variantIds)),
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

  const stockByVariant = new Map<number, number>();
  [...stockRows]
    .sort(
      (left, right) =>
        new Date(right.createdAt ?? 0).getTime() - new Date(left.createdAt ?? 0).getTime(),
    )
    .forEach((row) => {
      if (!stockByVariant.has(row.variantId)) {
        stockByVariant.set(row.variantId, row.stock);
      }
    });

  const items = itemRows.map((row) => {
    const price = getActivePriceValue(pricesByVariant.get(row.variantId) ?? []);
    const quantity = Math.max(1, row.quantity);
    const lineTotal = price * quantity;
    const stock = stockByVariant.get(row.variantId) ?? 0;

    return {
      variantId: row.variantId,
      slug: row.variantSlug,
      title: row.variantName,
      description: row.description,
      image: imageByVariant.get(row.variantId) ?? "/logoresized.png",
      price,
      quantity,
      lineTotal,
      inStock: stock > 0,
    } satisfies CartItemView;
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    subtotal,
    totalQuantity,
  };
};

export const addCartItem = async (
  userId: string,
  variantId: number,
  quantity = 1,
): Promise<CartSnapshot> => {
  const cartId = await getOrCreateCartId(userId);
  const incrementBy = Math.max(1, Math.trunc(Number(quantity) || 1));

  const [existing] = await db
    .select({ id: itemeCos.id, qty: itemeCos.cantitate })
    .from(itemeCos)
    .where(and(eq(itemeCos.cosId, cartId), eq(itemeCos.variantaProdusId, variantId)))
    .limit(1);

  if (existing) {
    await db
      .update(itemeCos)
      .set({ cantitate: existing.qty + incrementBy })
      .where(eq(itemeCos.id, existing.id));
  } else {
    await db.insert(itemeCos).values({
      cosId: cartId,
      variantaProdusId: variantId,
      cantitate: incrementBy,
    });
  }

  await db
    .update(cosuri)
    .set({ updatedAt: sql`now()` })
    .where(eq(cosuri.id, cartId));

  return getCartSnapshot(userId);
};

export const setCartItemQuantity = async (
  userId: string,
  variantId: number,
  quantity: number,
): Promise<CartSnapshot> => {
  const cartId = await getOrCreateCartId(userId);
  const normalizedQty = Math.trunc(quantity);

  if (normalizedQty <= 0) {
    await db
      .delete(itemeCos)
      .where(and(eq(itemeCos.cosId, cartId), eq(itemeCos.variantaProdusId, variantId)));
    await db
      .update(cosuri)
      .set({ updatedAt: sql`now()` })
      .where(eq(cosuri.id, cartId));
    return getCartSnapshot(userId);
  }

  const [existing] = await db
    .select({ id: itemeCos.id })
    .from(itemeCos)
    .where(and(eq(itemeCos.cosId, cartId), eq(itemeCos.variantaProdusId, variantId)))
    .limit(1);

  if (existing) {
    await db
      .update(itemeCos)
      .set({ cantitate: normalizedQty })
      .where(eq(itemeCos.id, existing.id));
  } else {
    await db.insert(itemeCos).values({
      cosId: cartId,
      variantaProdusId: variantId,
      cantitate: normalizedQty,
    });
  }

  await db
    .update(cosuri)
    .set({ updatedAt: sql`now()` })
    .where(eq(cosuri.id, cartId));

  return getCartSnapshot(userId);
};

export const removeCartItem = async (
  userId: string,
  variantId: number,
): Promise<CartSnapshot> => {
  const [cartRow] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, userId))
    .limit(1);

  if (!cartRow) {
    return { items: [], subtotal: 0, totalQuantity: 0 };
  }

  await db
    .delete(itemeCos)
    .where(and(eq(itemeCos.cosId, cartRow.id), eq(itemeCos.variantaProdusId, variantId)));

  await db
    .update(cosuri)
    .set({ updatedAt: sql`now()` })
    .where(eq(cosuri.id, cartRow.id));

  return getCartSnapshot(userId);
};

export const clearCart = async (userId: string): Promise<CartSnapshot> => {
  const [cartRow] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, userId))
    .limit(1);

  if (!cartRow) {
    return { items: [], subtotal: 0, totalQuantity: 0 };
  }

  await db.delete(itemeCos).where(eq(itemeCos.cosId, cartRow.id));
  await db
    .update(cosuri)
    .set({ updatedAt: sql`now()` })
    .where(eq(cosuri.id, cartRow.id));
  return { items: [], subtotal: 0, totalQuantity: 0 };
};
