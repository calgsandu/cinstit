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
 * Safari ITP workaround: Safari does not send first-party cookies on
 * navigations that arrive through a cross-site redirect chain (Google →
 * Neon → our callback).  When we detect the challenge cookie is missing,
 * we return a tiny HTML page that meta-refreshes to the same URL.  The
 * second request is a same-site navigation, so Safari sends the cookie.
 */

const IS_DEV = process.env.NODE_ENV !== "production";
const NEON_AUTH_URL = (
  process.env.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_URL
)?.trim();
const APP_URL = process.env.APP_URL?.trim();
const SECURE_PFX = "__Secure-neon-auth.";
const DEV_PFX = "neon-auth.";

const sessionError = (request: NextRequest, redirectTo: string) => {
  const origin = APP_URL || new URL(request.url).origin;
  return NextResponse.redirect(
    new URL(
      buildAuthDialogHomePath({ error: "session", mode: "sign-in", redirectTo }),
      origin,
    ),
  );
};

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
 * Check if the request carries any neon-auth cookies.
 */
function hasNeonCookies(request: NextRequest): boolean {
  const cookieHeader = request.headers.get("cookie") ?? "";
  return neonCookiesForUpstream(cookieHeader).length > 0;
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

  const upstreamUrl = new URL(`${NEON_AUTH_URL}/get-session`);
  upstreamUrl.searchParams.set("neon_auth_session_verifier", verifier);
  const publicOrigin = APP_URL || new URL(request.url).origin;

  try {
    const res = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: {
        Cookie: neonCookies,
        Origin: publicOrigin,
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

/**
 * Return a minimal HTML page that immediately navigates to the given path.
 * This turns a cross-site redirect into a same-site navigation so that
 * Safari sends first-party cookies on the follow-up request.
 */
function safariCookieBounce(path: string): NextResponse {
  const safe = path.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const html = `<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=${safe}"><title>Redirecting…</title></head><body></body></html>`;
  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function GET(request: NextRequest) {
  const redirectTo = sanitizeRedirectTo(
    request.nextUrl.searchParams.get(AUTH_REDIRECT_QUERY_PARAM),
  );
  const publicOrigin = APP_URL || new URL(request.url).origin;

  const verifier = request.nextUrl.searchParams.get("neon_auth_session_verifier");

  // ── Verifier exchange ──
  if (verifier) {
    // Safari ITP fix: if the challenge cookie is missing (cross-site redirect
    // stripped it), bounce through an HTML page so the next request is same-site.
    if (!hasNeonCookies(request) && !request.nextUrl.searchParams.has("_sc")) {
      const bounceUrl = new URL(request.url);
      bounceUrl.searchParams.set("_sc", "1");
      return safariCookieBounce(bounceUrl.pathname + bounceUrl.search);
    }

    const neonRes = await exchangeVerifier(request, verifier);
    if (!neonRes) {
      return sessionError(request, redirectTo);
    }

    // Parse session data to get user ID
    const sessionData = await neonRes.json().catch(() => null);
    const userId = extractUserId(sessionData);

    if (!userId) {
      return sessionError(request, redirectTo);
    }

    // Finalize: merge guest cart, revalidate paths, etc.
    await finalizeAuthenticatedSession(userId);

    // Build redirect response with session cookies from Neon
    const response = NextResponse.redirect(new URL(redirectTo, publicOrigin));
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
