import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_REDIRECT_QUERY_PARAM,
  buildAuthCallbackPath,
  buildAuthDialogHomePath,
  sanitizeRedirectTo,
} from "@/features/storefront/lib/auth-dialog";
import { normalizeDevNeonSetCookie, normalizeProdNeonSetCookie } from "@/lib/server/neon-auth-dev-cookies";

/**
 * Initiates Google OAuth by calling Neon Auth's /sign-in/social directly
 * (not through the internal /api/auth proxy).
 *
 * This guarantees that Set-Cookie headers (the challenge cookie) are
 * preserved and forwarded to the browser.
 */

const IS_DEV = process.env.NODE_ENV !== "production";
const NEON_AUTH_URL = (
  process.env.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_URL
)?.trim();
const APP_URL = process.env.APP_URL?.trim();
const SECURE_PFX = "__Secure-neon-auth.";
const DEV_PFX = "neon-auth.";

const errorRedirect = (request: NextRequest, redirectTo: string) => {
  const origin = APP_URL || new URL(request.url).origin;
  return NextResponse.redirect(
    new URL(
      buildAuthDialogHomePath({ error: "google", mode: "sign-in", redirectTo }),
      origin,
    ),
  );
};

/** Map neon-auth.* browser cookies → __Secure-neon-auth.* for Neon backend. */
function neonCookiesFromRequest(request: NextRequest): string {
  const raw = request.headers.get("cookie") ?? "";
  const parts: string[] = [];
  for (const seg of raw.split(/;\s*/)) {
    const eq = seg.indexOf("=");
    if (eq < 0) continue;
    const name = seg.slice(0, eq).trim();
    if (name.startsWith(SECURE_PFX)) {
      parts.push(seg);
    } else if (IS_DEV && name.startsWith(DEV_PFX)) {
      parts.push(`${SECURE_PFX}${name.slice(DEV_PFX.length)}=${seg.slice(eq + 1)}`);
    }
  }
  return parts.join("; ");
}

export async function GET(request: NextRequest) {
  if (!NEON_AUTH_URL) return errorRedirect(request, "/account");

  const redirectTo = sanitizeRedirectTo(
    request.nextUrl.searchParams.get(AUTH_REDIRECT_QUERY_PARAM),
  );
  const publicOrigin = APP_URL || new URL(request.url).origin;
  const callbackUrl = new URL(buildAuthCallbackPath(redirectTo), publicOrigin);
  const errorUrl = new URL(
    buildAuthDialogHomePath({ error: "google", mode: "sign-in", redirectTo }),
    publicOrigin,
  );

  // Call Neon Auth directly (not through the /api/auth proxy).
  let neonRes: Response;
  try {
    neonRes = await fetch(`${NEON_AUTH_URL}/sign-in/social`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Origin: publicOrigin,
        Cookie: neonCookiesFromRequest(request),
        "x-neon-auth-middleware": "true",
      },
      body: JSON.stringify({
        provider: "google",
        callbackURL: callbackUrl.toString(),
        errorCallbackURL: errorUrl.toString(),
        newUserCallbackURL: callbackUrl.toString(),
        requestSignUp: true,
      }),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return errorRedirect(request, redirectTo);
  }

  const setCookies =
    typeof neonRes.headers.getSetCookie === "function"
      ? neonRes.headers.getSetCookie()
      : [];

  if (!neonRes.ok) {
    return errorRedirect(request, redirectTo);
  }

  const body = (await neonRes.json().catch(() => null)) as {
    url?: string;
    redirect?: boolean;
  } | null;

  if (!body?.url || body.redirect !== true) {
    return errorRedirect(request, redirectTo);
  }

  // Redirect to Google, forwarding Set-Cookie headers (challenge cookie).
  const response = NextResponse.redirect(body.url);

  for (const c of setCookies) {
    response.headers.append(
      "Set-Cookie",
      IS_DEV ? normalizeDevNeonSetCookie(c) : normalizeProdNeonSetCookie(c),
    );
  }

  return response;
}
