import { headers } from "next/headers";

/**
 * Validate the user's session by reading the session token cookie from the
 * request headers and calling Neon Auth's /get-session endpoint directly.
 *
 * This deliberately avoids auth.getSession() because that function may call
 * cookies().set() (to cache session data), which throws in read-only contexts
 * such as React Server Components.
 */

const NEON_AUTH_URL = (
  process.env.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_URL
)?.trim();

/**
 * Extract the raw session token value from a cookie header string.
 * Checks both the production (`__Secure-neon-auth.session_token`) and
 * dev (`neon-auth.session_token`) cookie names.
 */
function extractSessionToken(cookieHeader: string): string | null {
  for (const part of cookieHeader.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (
      name === "__Secure-neon-auth.session_token" ||
      name === "neon-auth.session_token"
    ) {
      return part.slice(eq + 1).trim() || null;
    }
  }
  return null;
}

export const getAuthenticatedUserId = async (): Promise<string | null> => {
  if (!NEON_AUTH_URL) return null;

  try {
    const headerStore = await headers();
    const cookieHeader = headerStore.get("cookie") ?? "";
    const token = extractSessionToken(cookieHeader);

    if (!token) {
      console.log("[auth-session] no session token found in cookies");
      return null;
    }

    // Validate the token by calling Neon's /get-session endpoint directly.
    // Always send the __Secure- prefixed cookie name — that's what Neon expects.
    const res = await fetch(`${NEON_AUTH_URL}/get-session`, {
      headers: {
        Cookie: `__Secure-neon-auth.session_token=${token}`,
        "x-neon-auth-proxy": "next",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      console.log("[auth-session] Neon /get-session failed:", res.status);
      return null;
    }

    const data = (await res.json()) as { user?: { id?: string } } | null;
    return data?.user?.id?.trim() || null;
  } catch (error) {
    console.error("[auth-session] error:", error);
    return null;
  }
};
