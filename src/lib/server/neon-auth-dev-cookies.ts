const NEON_SECURE_PREFIX = "__Secure-neon-auth.";
const NEON_DEV_PREFIX = "neon-auth.";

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
