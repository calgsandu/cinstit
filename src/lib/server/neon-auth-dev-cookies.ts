const NEON_SECURE_PREFIX = "__Secure-neon-auth.";
const NEON_DEV_PREFIX = "neon-auth.";

/**
 * Normalize Neon Auth Set-Cookie headers for production (Safari ITP fix).
 * Safari blocks SameSite=None and Partitioned cookies in OAuth redirect chains.
 * SameSite=Lax works because OAuth redirects are top-level GET navigations.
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
  if (!/;\s*SameSite=/i.test(result)) {
    result = result + "; SameSite=Lax";
  }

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
