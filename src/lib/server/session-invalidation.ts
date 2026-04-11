/**
 * Session invalidation for privilege changes (ban, role change).
 *
 * Two layers:
 * 1. Neon Auth API call — attempts to revoke all sessions for a user via the
 *    auth service.  Best-effort; if the API is unavailable the in-process
 *    blocklist still catches it.
 * 2. In-process blocklist — a short-lived cache of user IDs whose sessions
 *    should be rejected by the middleware.  Covers the window between the API
 *    call and the next Neon Auth session validation.  Entries expire after
 *    SESSION_BLOCKLIST_TTL_MS (default 10 minutes).
 *
 * The middleware calls `isUserSessionBlocked(userId)` on every protected-route
 * request AFTER Neon Auth confirms the session token is valid.
 */

const NEON_AUTH_URL = (
  process.env.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_URL
)?.trim();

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
 * This ensures the middleware rejects their session even if the Neon Auth
 * revocation API call fails or hasn't propagated yet.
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
 * Called by the middleware after Neon Auth confirms the session is valid.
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
 * Attempt to revoke all active sessions for a user via the Neon Auth API.
 * Best-effort — logs errors but never throws.
 */
export const revokeNeonAuthSessions = async (userId: string) => {
  if (!NEON_AUTH_URL) {
    console.warn("[session-invalidation] NEON_AUTH_URL not configured; skipping API revocation.");
    return;
  }

  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return;

  try {
    // Neon Auth (Stack Auth) server API: revoke all sessions for a user.
    const response = await fetch(
      `${NEON_AUTH_URL}/api/v1/users/${encodeURIComponent(normalizedUserId)}/sessions`,
      {
        method: "DELETE",
        headers: {
          "x-neon-auth-proxy": "next",
          "Content-Type": "application/json",
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      // Log but don't throw — the in-process blocklist is the fallback.
      console.warn(
        `[session-invalidation] Neon Auth session revocation returned ${response.status} for user ${normalizedUserId}.`,
      );
    }
  } catch (error) {
    console.error(
      "[session-invalidation] Failed to call Neon Auth session revocation API:",
      error instanceof Error ? error.message : error,
    );
  }
};

/**
 * Invalidate all sessions for a user after a privilege change.
 * Combines the Neon Auth API call with the in-process blocklist.
 */
export const invalidateUserSessions = async (
  userId: string,
  reason: string,
) => {
  blockUserSessions(userId, reason);
  await revokeNeonAuthSessions(userId);
};
