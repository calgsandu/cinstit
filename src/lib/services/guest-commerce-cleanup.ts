import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cosuri, dorinte } from "@/lib/db/schema";

const GUEST_USER_PREFIX = "guest_";
const CLEANUP_INTERVAL_MS = 1000 * 60 * 15;

let lastCleanupStartedAt = 0;
let cleanupInFlight: Promise<void> | null = null;
let schemaSupportsGuestCommerceCleanup = true;

export const isGuestCommerceUser = (userId: string) =>
  userId.trim().toLowerCase().startsWith(GUEST_USER_PREFIX);

const runCleanup = async () => {
  try {
    await Promise.all([
      db.execute(sql`
        delete from "dorinte"
        where "user_id" like 'guest_%'
          and "updated_at" < now() - interval '7 days'
      `),
      db.execute(sql`
        delete from "cosuri"
        where "user_id" like 'guest_%'
          and "updated_at" < now() - interval '7 days'
      `),
    ]);
  } catch (error) {
    schemaSupportsGuestCommerceCleanup = false;
    console.warn(
      "[guest-commerce-cleanup] Skipping cleanup because updated_at columns are not available yet.",
      error,
    );
  }
};

export const cleanupExpiredGuestCommerceState = async () => {
  if (!schemaSupportsGuestCommerceCleanup) {
    return;
  }

  const now = Date.now();
  if (cleanupInFlight) {
    return cleanupInFlight;
  }

  if (now - lastCleanupStartedAt < CLEANUP_INTERVAL_MS) {
    return;
  }

  lastCleanupStartedAt = now;
  cleanupInFlight = runCleanup().finally(() => {
    cleanupInFlight = null;
  });

  await cleanupInFlight;
};

export const touchGuestCartActivity = async (userId: string) => {
  if (!schemaSupportsGuestCommerceCleanup || !isGuestCommerceUser(userId)) {
    return;
  }

  try {
    await db
      .update(cosuri)
      .set({ updatedAt: sql`now()` })
      .where(eq(cosuri.userId, userId));
  } catch (error) {
    schemaSupportsGuestCommerceCleanup = false;
    console.warn(
      "[guest-commerce-cleanup] Skipping cart activity touch because updated_at column is not available yet.",
      error,
    );
  }
};

export const touchGuestWishlistActivity = async (userId: string) => {
  if (!schemaSupportsGuestCommerceCleanup || !isGuestCommerceUser(userId)) {
    return;
  }

  try {
    await db
      .update(dorinte)
      .set({ updatedAt: sql`now()` })
      .where(eq(dorinte.userId, userId));
  } catch (error) {
    schemaSupportsGuestCommerceCleanup = false;
    console.warn(
      "[guest-commerce-cleanup] Skipping wishlist activity touch because updated_at column is not available yet.",
      error,
    );
  }
};
