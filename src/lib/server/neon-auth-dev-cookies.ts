const NEON_SECURE_PREFIX = "__Secure-neon-auth.";
const NEON_DEV_PREFIX = "neon-auth.";

/**
 * Normalize Neon Auth cookies for production to fix Safari ITP compatibility.
 * Safari blocks SameSite=None and Partitioned cookies in OAuth redirect chains.
 * SameSite=Lax is safe here because OAuth redirects are top-level GET navigations.
 */
export function normalizeProdNeonSetCookie(setCookieLine: string): string {
  if (!setCookieLine.startsWith(NEON_SECURE_PREFIX)) {
    return setCookieLine;
  }

  let result = setCookieLine;
  result = result.replace(/;\s*Partitioned(?=\s*(?:;|$))/gi, "");
  result = result.replace(
    /;\s*SameSite=None(?=\s*(?:;|$))/gi,
    "; SameSite=Lax",
  );

  return result;
}

export function normalizeDevNeonSetCookie(setCookieLine: string): string {
  if (!setCookieLine.startsWith(NEON_SECURE_PREFIX)) {
    return setCookieLine;
  }

  let result = NEON_DEV_PREFIX + setCookieLine.slice(NEON_SECURE_PREFIX.length);

  // Safari rejects HTTP cookies that keep Secure-only attributes after we
  // downgrade them for localhost development.
  result = result.replace(/;\s*Secure(?=\s*(?:;|$))/gi, "");
  result = result.replace(/;\s*Partitioned(?=\s*(?:;|$))/gi, "");
  result = result.replace(
    /;\s*SameSite=None(?=\s*(?:;|$))/gi,
    "; SameSite=Lax",
  );

  return result;
}
