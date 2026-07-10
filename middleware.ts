import { NextRequest, NextResponse } from "next/server";
import { buildAuthDialogHomePath } from "@/features/storefront/lib/auth-dialog";
import { getApprovedImageCspSources } from "@/lib/security/media-sources";
import { isBlockedCrawlerUserAgent } from "@/lib/security/bot-policy";
import { isUserSessionBlocked } from "@/lib/server/session-invalidation";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const NEON_AUTH_URL = (
  process.env.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_URL
)?.trim();
const SECURE_PFX = "__Secure-neon-auth.";
const DEV_PFX = "neon-auth.";

const PROTECTED_PREFIXES = ["/account", "/dashboard"];

// ---------------------------------------------------------------------------
// Cookie helpers
// ---------------------------------------------------------------------------

/**
 * In dev the browser stores `neon-auth.*` cookies.  The Neon library only
 * looks for `__Secure-neon-auth.*`.  Inject the __Secure- aliases so the
 * library can find them.
 */
function withSecureAliases(request: NextRequest): NextRequest {
  if (IS_PRODUCTION) return request;
  const raw = request.headers.get("cookie") ?? "";
  if (!raw.includes(DEV_PFX)) return request;

  const additions: string[] = [];
  for (const part of raw.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (name.startsWith(DEV_PFX) && !name.startsWith(SECURE_PFX)) {
      additions.push(
        `${SECURE_PFX}${name.slice(DEV_PFX.length)}=${part.slice(eq + 1)}`,
      );
    }
  }
  if (!additions.length) return request;

  const h = new Headers(request.headers);
  h.set("cookie", `${raw}; ${additions.join("; ")}`);
  return new NextRequest(request.url, { headers: h });
}

/** Extract a raw session token value from a cookie header string. */
function extractSessionToken(cookieHeader: string): string | null {
  for (const part of cookieHeader.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (
      name === `${SECURE_PFX}session_token` ||
      name === `${DEV_PFX}session_token`
    ) {
      return part.slice(eq + 1).trim() || null;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Session validation (direct Neon call — no library dependency)
// ---------------------------------------------------------------------------

/**
 * Validate the session and return the authenticated user ID, or null if the
 * session is invalid or the user has been blocked via session invalidation.
 */
async function getValidSessionUserId(cookieHeader: string): Promise<string | null> {
  const token = extractSessionToken(cookieHeader);
  if (!token || !NEON_AUTH_URL) return null;
  try {
    const res = await fetch(`${NEON_AUTH_URL}/get-session`, {
      headers: {
        Cookie: `${SECURE_PFX}session_token=${token}`,
        "x-neon-auth-proxy": "next",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: { id?: string } } | null;
    const userId = data?.user?.id?.trim();
    if (!userId) return null;

    // Check the in-process blocklist (populated when a user is banned or has
    // their role changed — see session-invalidation.ts).
    if (isUserSessionBlocked(userId)) return null;

    return userId;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// CSP
// ---------------------------------------------------------------------------

function buildCSP(nonce: string): string {
  const cloudinaryCloudName = (
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  )?.trim();
  const cloudinaryOrigin = cloudinaryCloudName
    ? "https://res.cloudinary.com"
    : null;

  const imgSrc = [
    "'self'",
    "data:",
    "blob:",
    ...(cloudinaryOrigin ? [cloudinaryOrigin] : []),
    ...getApprovedImageCspSources(),
  ].join(" ");

  const connectSrc = [
    "'self'",
    ...(IS_PRODUCTION
      ? []
      : ["http://localhost:3000", "http://127.0.0.1:3000", "ws://localhost:3000", "ws://127.0.0.1:3000"]),
  ].join(" ");

  const frameSrc = [
    "'self'",
    "https://maib.ecommerce.md",
    "https://euplatesc.maibmerchants.md",
    "https://maibmerchants.md",
  ].join(" ");

  const scriptSrc = IS_PRODUCTION
    ? `'self' 'nonce-${nonce}'`
    : `'self' 'unsafe-inline' 'unsafe-eval'`;

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "form-action 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    `connect-src ${connectSrc}`,
    "font-src 'self' data:",
    `frame-src ${frameSrc}`,
    ...(IS_PRODUCTION ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
}

const redirectTarget = (r: NextRequest) =>
  `${r.nextUrl.pathname}${r.nextUrl.search}`;

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

export default async function middleware(request: NextRequest) {
  if (
    request.nextUrl.pathname !== "/robots.txt" &&
    isBlockedCrawlerUserAgent(request.headers.get("user-agent"))
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCSP(nonce);

  // Inject __Secure- cookie aliases for dev
  const patched = withSecureAliases(request);

  // Request headers forwarded to server components / route handlers
  const reqHeaders = new Headers(patched.headers);
  reqHeaders.set("x-nonce", nonce);

  // ------------------------------------------------------------------
  // Protected routes — validate session directly with Neon.
  // ------------------------------------------------------------------
  if (isProtected(patched.nextUrl.pathname)) {
    const cookieHeader = patched.headers.get("cookie") ?? "";
    const userId = await getValidSessionUserId(cookieHeader);

    if (!userId) {
      const loginUrl = buildAuthDialogHomePath({
        mode: "sign-in",
        redirectTo: redirectTarget(request),
      });
      const res = NextResponse.redirect(new URL(loginUrl, request.url));
      res.headers.set("Content-Security-Policy", csp);
      return res;
    }
  }

  // ------------------------------------------------------------------
  // Default: forward request with nonce + CSP
  // ------------------------------------------------------------------
  const res = NextResponse.next({ request: { headers: reqHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico).*)"],
};
