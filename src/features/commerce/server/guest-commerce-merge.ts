import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cosuri, dorinte, dorinteItems, itemeCos } from "@/lib/db/schema";
import { isGuestCommerceUser } from "@/features/commerce/server/guest-commerce-cleanup";

let cartUpdatedAtSupported = true;
let wishlistUpdatedAtSupported = true;

const touchCartUpdatedAt = async (cartId: number) => {
  if (!cartUpdatedAtSupported) {
    return;
  }

  try {
    await db
      .update(cosuri)
      .set({ updatedAt: sql`now()` })
      .where(eq(cosuri.id, cartId));
  } catch (error) {
    cartUpdatedAtSupported = false;
    console.warn(
      "[guest-commerce-merge] Skipping cart updated_at touch because the column is not available yet.",
      error,
    );
  }
};

const touchWishlistUpdatedAt = async (wishlistId: number) => {
  if (!wishlistUpdatedAtSupported) {
    return;
  }

  try {
    await db
      .update(dorinte)
      .set({ updatedAt: sql`now()` })
      .where(eq(dorinte.id, wishlistId));
  } catch (error) {
    wishlistUpdatedAtSupported = false;
    console.warn(
      "[guest-commerce-merge] Skipping wishlist updated_at touch because the column is not available yet.",
      error,
    );
  }
};

const getOrCreateCartId = async (userId: string) => {
  const [existing] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, userId))
    .limit(1);

  if (existing) return existing.id;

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
    throw new Error("Nu s-a putut initializa cosul pentru merge.");
  }

  return retried.id;
};

const getOrCreateWishlistId = async (userId: string) => {
  const [existing] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, userId))
    .limit(1);

  if (existing) return existing.id;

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
    throw new Error("Nu s-a putut initializa lista de favorite pentru merge.");
  }

  return retried.id;
};

const mergeGuestCartIntoUser = async (guestUserId: string, authUserId: string) => {
  const [guestCart] = await db
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, guestUserId))
    .limit(1);

  if (!guestCart) {
    return false;
  }

  const authCartId = await getOrCreateCartId(authUserId);
  const [guestItems, authItems] = await Promise.all([
    db
      .select({
        variantId: itemeCos.variantaProdusId,
        quantity: itemeCos.cantitate,
      })
      .from(itemeCos)
      .where(eq(itemeCos.cosId, guestCart.id)),
    db
      .select({
        id: itemeCos.id,
        variantId: itemeCos.variantaProdusId,
        quantity: itemeCos.cantitate,
      })
      .from(itemeCos)
      .where(eq(itemeCos.cosId, authCartId)),
  ]);

  const authByVariant = new Map(authItems.map((item) => [item.variantId, item]));

  for (const guestItem of guestItems) {
    const existing = authByVariant.get(guestItem.variantId);

    if (existing) {
      await db
        .update(itemeCos)
        .set({ cantitate: existing.quantity + guestItem.quantity })
        .where(eq(itemeCos.id, existing.id));
      continue;
    }

    await db.insert(itemeCos).values({
      cosId: authCartId,
      variantaProdusId: guestItem.variantId,
      cantitate: guestItem.quantity,
    });
  }

  await touchCartUpdatedAt(authCartId);

  await db.delete(cosuri).where(eq(cosuri.id, guestCart.id));
  return guestItems.length > 0;
};

const mergeGuestWishlistIntoUser = async (guestUserId: string, authUserId: string) => {
  const [guestWishlist] = await db
    .select({ id: dorinte.id })
    .from(dorinte)
    .where(eq(dorinte.userId, guestUserId))
    .limit(1);

  if (!guestWishlist) {
    return false;
  }

  const authWishlistId = await getOrCreateWishlistId(authUserId);
  const [guestItems, authItems] = await Promise.all([
    db
      .select({
        variantId: dorinteItems.variantaProdusId,
      })
      .from(dorinteItems)
      .where(eq(dorinteItems.dorinteId, guestWishlist.id)),
    db
      .select({
        variantId: dorinteItems.variantaProdusId,
      })
      .from(dorinteItems)
      .where(eq(dorinteItems.dorinteId, authWishlistId)),
  ]);

  const authVariantIds = new Set(authItems.map((item) => item.variantId));

  for (const guestItem of guestItems) {
    if (authVariantIds.has(guestItem.variantId)) {
      continue;
    }

    await db.insert(dorinteItems).values({
      dorinteId: authWishlistId,
      variantaProdusId: guestItem.variantId,
    });
  }

  await touchWishlistUpdatedAt(authWishlistId);

  await db.delete(dorinte).where(eq(dorinte.id, guestWishlist.id));
  return guestItems.length > 0;
};

export const mergeGuestCommerceIntoAuthenticatedUser = async (
  guestUserId: string | null,
  authUserId: string,
) => {
  const normalizedAuthUserId = authUserId.trim();
  const normalizedGuestUserId = guestUserId?.trim() || null;

  if (!normalizedAuthUserId || !normalizedGuestUserId) {
    return false;
  }

  if (
    normalizedGuestUserId === normalizedAuthUserId ||
    !isGuestCommerceUser(normalizedGuestUserId)
  ) {
    return false;
  }

  const [mergedCart, mergedWishlist] = await Promise.all([
    mergeGuestCartIntoUser(normalizedGuestUserId, normalizedAuthUserId),
    mergeGuestWishlistIntoUser(normalizedGuestUserId, normalizedAuthUserId),
  ]);

  return mergedCart || mergedWishlist;
};
