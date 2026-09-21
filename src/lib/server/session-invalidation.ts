/**
 * Invalidarea sesiunilor la schimbari de privilegii (ban, schimbare de rol).
 *
 * Doua straturi:
 * 1. Stergerea sesiunilor din baza — cu Better Auth gazduit de noi, sesiunile
 *    sunt randuri in `neon_auth.session`, deci stergerea le omoara pe loc.
 *    Inainte de migrare asta era un apel HTTP best-effort catre Neon Auth.
 * 2. Blocklist in proces — un cache scurt de ID-uri respinse de
 *    `getAuthenticatedUserId`. Acopera fereastra dintre stergere si replicarea
 *    ei in alte instante, si tine loc de plasa daca stergerea esueaza.
 *    Intrarile expira dupa SESSION_BLOCKLIST_TTL_MS (implicit 10 minute).
 */

import { auth } from "@/lib/server/auth";

const SESSION_BLOCKLIST_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_BLOCKLIST_SIZE = 500;

type BlocklistEntry = {
  userId: string;
  expiresAt: number;
  reason: string;
};

const blocklist = new Map<string, BlocklistEntry>();

const pruneExpired = () => {
  const now = Date.now();
  for (const [key, entry] of blocklist) {
    if (entry.expiresAt <= now) {
      blocklist.delete(key);
    }
  }
};

/**
 * Add a user to the in-process session blocklist.
 * This ensures requests are rejected even if the database deletion fails or
 * another instance still holds a cached session.
 */
export const blockUserSessions = (userId: string, reason: string) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return;

  if (blocklist.size >= MAX_BLOCKLIST_SIZE) {
    pruneExpired();
  }

  blocklist.set(normalizedUserId, {
    userId: normalizedUserId,
    expiresAt: Date.now() + SESSION_BLOCKLIST_TTL_MS,
    reason,
  });
};

/**
 * Check whether a user's sessions are currently blocked.
 * Called by `getAuthenticatedUserId` after Better Auth validates the session.
 */
export const isUserSessionBlocked = (userId: string): boolean => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return false;

  const entry = blocklist.get(normalizedUserId);
  if (!entry) return false;

  if (entry.expiresAt <= Date.now()) {
    blocklist.delete(normalizedUserId);
    return false;
  }

  return true;
};

/**
 * Remove a user from the blocklist (e.g. after unbanning).
 */
export const unblockUserSessions = (userId: string) => {
  blocklist.delete(userId.trim());
};

/**
 * Delete every stored session for a user.
 * Best-effort — logs errors but never throws, because the blocklist is the
 * fallback.
 */
export const revokeStoredSessions = async (userId: string) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return;

  try {
    const context = await auth.$context;
    await context.internalAdapter.deleteUserSessions(normalizedUserId);
  } catch (error) {
    console.error(
      "[session-invalidation] Nu am putut sterge sesiunile utilizatorului:",
      error instanceof Error ? error.message : error,
    );
  }
};

/**
 * Invalidate all sessions for a user after a privilege change.
 * Combines the database deletion with the in-process blocklist.
 */
export const invalidateUserSessions = async (
  userId: string,
  reason: string,
) => {
  blockUserSessions(userId, reason);
  await revokeStoredSessions(userId);
};
