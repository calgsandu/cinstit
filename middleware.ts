import { NextRequest, NextResponse } from "next/server";
import { buildAuthDialogHomePath } from "@/features/storefront/lib/auth-dialog";
import { getApprovedImageCspSources } from "@/lib/security/media-sources";
import { isBlockedCrawlerUserAgent } from "@/lib/security/bot-policy";
import { getSessionCookie } from "better-auth/cookies";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const IS_PRODUCTION = process.env.NODE_ENV === "production";

const PROTECTED_PREFIXES = ["/account", "/dashboard"];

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

  // Request headers forwarded to server components / route handlers
  const reqHeaders = new Headers(request.headers);
  reqHeaders.set("x-nonce", nonce);

  // ------------------------------------------------------------------
  // Protected routes.
  //
  // Verificare optimista: doar prezenta cookie-ului semnat de sesiune, fara
  // interogare in baza. Middleware-ul ruleaza pe edge si rolul lui aici este
  // doar sa scuteasca utilizatorul de un ecran gol inainte de dialogul de
  // login. Validarea reala ramane pe server, in pagini — `/account` apeleaza
  // getAuthenticatedUserId(), iar layout-ul de `/dashboard` apeleaza
  // requireAuthenticatedAdminUser() — deci un cookie expirat sau falsificat
  // nu deschide nimic.
  // ------------------------------------------------------------------
  if (isProtected(request.nextUrl.pathname) && !getSessionCookie(request)) {
    const loginUrl = buildAuthDialogHomePath({
      mode: "sign-in",
      redirectTo: redirectTarget(request),
    });
    const res = NextResponse.redirect(new URL(loginUrl, request.url));
    res.headers.set("Content-Security-Policy", csp);
    return res;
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
