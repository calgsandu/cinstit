import { NextRequest, NextResponse } from "next/server";
import { finalizeAuthenticatedSession } from "@/features/storefront/server";
import {
  AUTH_REDIRECT_QUERY_PARAM,
  buildAuthDialogHomePath,
  sanitizeRedirectTo,
} from "@/features/storefront/lib/auth-dialog";
import { normalizeDevNeonSetCookie, normalizeProdNeonSetCookie } from "@/lib/server/neon-auth-dev-cookies";

/**
 * OAuth callback handler.
 *
 * When the browser returns from Google (via Neon) with a
 * `neon_auth_session_verifier` query parameter, this handler exchanges it
 * (together with the challenge cookie) for a session token by calling
 * Neon's /get-session endpoint directly.
 *
 * This avoids relying on `auth.middleware()` which requires `__Secure-`
 * prefixed cookies that don't work on HTTP localhost.
 */

const IS_DEV = process.env.NODE_ENV !== "production";
const NEON_AUTH_URL = (
  process.env.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_URL
)?.trim();
const SECURE_PFX = "__Secure-neon-auth.";
const DEV_PFX = "neon-auth.";

const sessionError = (request: NextRequest, redirectTo: string) =>
  NextResponse.redirect(
    new URL(
      buildAuthDialogHomePath({ error: "session", mode: "sign-in", redirectTo }),
      request.url,
    ),
  );

/**
 * Extract only neon-auth cookies from the cookie header and convert them
 * all to __Secure-neon-auth.* names (what Neon's backend expects).
 */
function neonCookiesForUpstream(cookieHeader: string): string {
  const parts: string[] = [];
  for (const seg of cookieHeader.split(/;\s*/)) {
    const eq = seg.indexOf("=");
    if (eq < 0) continue;
    const name = seg.slice(0, eq).trim();
    if (name.startsWith(SECURE_PFX)) {
      parts.push(seg);
    } else if (name.startsWith(DEV_PFX)) {
      parts.push(`${SECURE_PFX}${name.slice(DEV_PFX.length)}=${seg.slice(eq + 1)}`);
    }
  }
  return parts.join("; ");
}

/**
 * Exchange the OAuth verifier + challenge cookie for a session token
 * by calling Neon's /get-session endpoint directly.
 */
async function exchangeVerifier(
  request: NextRequest,
  verifier: string,
): Promise<Response | null> {
  if (!NEON_AUTH_URL) return null;

  const cookieHeader = request.headers.get("cookie") ?? "";
  const neonCookies = neonCookiesForUpstream(cookieHeader);

  // Build the upstream URL exactly like the library does:
  // /get-session?neon_auth_session_verifier=XXX (plus any other params)
  const upstreamUrl = new URL(`${NEON_AUTH_URL}/get-session`);
  upstreamUrl.searchParams.set("neon_auth_session_verifier", verifier);

  try {
    const origin = new URL(request.url).origin;
    console.log("[auth-callback] exchangeVerifier:", {
      upstreamUrl: upstreamUrl.toString(),
      origin,
      hasCookies: neonCookies.length > 0,
      cookieNames: neonCookies.split("; ").map(c => c.split("=")[0]).filter(Boolean),
    });

    const res = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: {
        Cookie: neonCookies,
        Origin: origin,
        "x-neon-auth-middleware": "true",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[auth-callback] Neon returned non-OK:", res.status, body.slice(0, 500));
      return null;
    }

    return res;
  } catch (err) {
    console.error("[auth-callback] fetch error:", err);
    return null;
  }
}

/**
 * Extract user ID from Neon's /get-session response.
 */
function extractUserId(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const user = (data as { user?: { id?: string } }).user;
  return user?.id?.trim() || null;
}

export async function GET(request: NextRequest) {
  const redirectTo = sanitizeRedirectTo(
    request.nextUrl.searchParams.get(AUTH_REDIRECT_QUERY_PARAM),
  );

  const verifier = request.nextUrl.searchParams.get("neon_auth_session_verifier");

  // ── Verifier exchange (first visit from Google/Neon redirect) ──
  if (verifier) {
    console.log("[auth-callback] Got verifier, attempting exchange...");
    const neonRes = await exchangeVerifier(request, verifier);
    if (!neonRes) {
      console.error("[auth-callback] exchangeVerifier returned null");
      return sessionError(request, redirectTo);
    }

    // Parse session data to get user ID
    const sessionData = await neonRes.json().catch(() => null);
    const userId = extractUserId(sessionData);

    if (!userId) {
      console.error("[auth-callback] No userId in session data:", JSON.stringify(sessionData).slice(0, 500));
      return sessionError(request, redirectTo);
    }
    console.log("[auth-callback] Success! userId:", userId);

    // Finalize: merge guest cart, revalidate paths, etc.
    await finalizeAuthenticatedSession(userId);

    // Build redirect response with session cookies from Neon
    const response = NextResponse.redirect(new URL(redirectTo, request.url));
    const setCookies =
      typeof neonRes.headers.getSetCookie === "function"
        ? neonRes.headers.getSetCookie()
        : [];

    for (const c of setCookies) {
      response.headers.append(
        "Set-Cookie",
        IS_DEV ? normalizeDevNeonSetCookie(c) : normalizeProdNeonSetCookie(c),
      );
    }

    return response;
  }

  // ── No verifier — session should already exist (e.g. Safari retry) ──
  return sessionError(request, redirectTo);
}
