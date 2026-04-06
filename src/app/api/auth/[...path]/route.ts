import { NextRequest } from "next/server";
import { normalizeDevNeonSetCookie } from "@/lib/server/neon-auth-dev-cookies";
import { auth } from "@/lib/server/neon-auth";

/**
 * Neon Auth API proxy.
 *
 * The Neon library uses hardcoded `__Secure-neon-auth.*` cookie names.
 * In dev (HTTP localhost) browsers store cookies as `neon-auth.*` because
 * the __Secure- prefix requires HTTPS.
 *
 * This wrapper translates cookies in both directions:
 *   REQUEST:   neon-auth.* → __Secure-neon-auth.*  (so the library finds them)
 *   RESPONSE:  __Secure-neon-auth.* → neon-auth.*  (so the browser stores them)
 */

const handlers = auth.handler();
const IS_DEV = process.env.NODE_ENV !== "production";
const SECURE_PFX = "__Secure-neon-auth.";
const DEV_PFX = "neon-auth.";

// ---------------------------------------------------------------------------
// Cookie helpers
// ---------------------------------------------------------------------------

/** Add __Secure-neon-auth.* aliases for every neon-auth.* cookie in the header. */
function injectSecureAliases(cookieHeader: string): string {
  const additions: string[] = [];
  for (const part of cookieHeader.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (name.startsWith(DEV_PFX) && !name.startsWith(SECURE_PFX)) {
      additions.push(`${SECURE_PFX}${name.slice(DEV_PFX.length)}=${part.slice(eq + 1)}`);
    }
  }
  return additions.length ? `${cookieHeader}; ${additions.join("; ")}` : cookieHeader;
}

/** Get all Set-Cookie strings from a Response (safe fallback). */
function getSetCookies(res: Response): string[] {
  if (typeof res.headers.getSetCookie === "function") {
    return res.headers.getSetCookie();
  }
  return [];
}

// ---------------------------------------------------------------------------
// Handler wrapper
// ---------------------------------------------------------------------------

type Handler = typeof handlers.GET;
type Args = Parameters<Handler>;

function wrap(handler: Handler): Handler {
  return (async (...args: Args) => {
    const incomingRequest = args[0] as Request;
    const rest = args.slice(1) as unknown[];
    let request: Request = incomingRequest;
    const nextRequest =
      incomingRequest instanceof NextRequest
        ? incomingRequest
        : new NextRequest(incomingRequest);

    // ── REQUEST: inject __Secure- aliases so the library finds dev cookies ──
    if (IS_DEV) {
      const raw = nextRequest.headers.get("cookie") ?? "";
      if (raw.includes(DEV_PFX)) {
        const h = new Headers(nextRequest.headers);
        h.set("cookie", injectSecureAliases(raw));
        request = new NextRequest(nextRequest, { headers: h });
      }
    }

    const response = await (handler as (...handlerArgs: unknown[]) => Promise<Response>)(
      request,
      ...rest,
    );

    // ── RESPONSE: strip __Secure- prefix so the browser can store them ──
    if (!IS_DEV) return response;

    const cookies = getSetCookies(response);
    if (!cookies.some((c) => c.startsWith(SECURE_PFX))) return response;

    const headers = new Headers(response.headers);
    headers.delete("set-cookie");
    for (const c of cookies) {
      headers.append("Set-Cookie", normalizeDevNeonSetCookie(c));
    }
    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  }) as Handler;
}

export const GET = wrap(handlers.GET);
export const POST = wrap(handlers.POST);
export const PUT = wrap(handlers.PUT);
export const DELETE = wrap(handlers.DELETE);
export const PATCH = wrap(handlers.PATCH);
