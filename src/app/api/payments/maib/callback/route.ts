import { NextResponse } from "next/server";
import {
  extractBestEffortIpv4,
  getAllowedMaibCallbackIps,
} from "@/lib/payments/maib";
import { createSlidingWindowRateLimiter } from "@/lib/security/sliding-window-rate-limit";
import { handleMaibCallback } from "@/features/commerce/server";

export const dynamic = "force-dynamic";

const parsePositiveInteger = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

const callbackWindowMs = parsePositiveInteger(
  process.env.MAIB_CALLBACK_RATE_LIMIT_WINDOW_MS,
  60_000,
);
const callbackPerIpMax = parsePositiveInteger(
  process.env.MAIB_CALLBACK_RATE_LIMIT_MAX,
  120,
);
const callbackGlobalMax = parsePositiveInteger(
  process.env.MAIB_CALLBACK_GLOBAL_RATE_LIMIT_MAX,
  500,
);

const perIpLimiter = createSlidingWindowRateLimiter({
  windowMs: callbackWindowMs,
  max: callbackPerIpMax,
});
const globalLimiter = createSlidingWindowRateLimiter({
  windowMs: callbackWindowMs,
  max: callbackGlobalMax,
});

const methodNotAllowed = () =>
  NextResponse.json({ ok: false, message: "Method not allowed." }, { status: 405 });

export async function POST(request: Request) {
  // cf-connecting-ip is overwritten by Cloudflare on every request, so it comes
  // first: x-forwarded-for is caller-supplied and Cloudflare only appends to it,
  // which would let anyone prepend a trusted MAIB ip and pass the allowlist.
  const sourceIp = extractBestEffortIpv4([
    request.headers.get("cf-connecting-ip"),
    request.headers.get("x-forwarded-for"),
    request.headers.get("x-real-ip"),
  ]);
  const trustedCallbackIps = getAllowedMaibCallbackIps();
  const isTrustedCallbackSource = Boolean(sourceIp && trustedCallbackIps.includes(sourceIp));

  if (!isTrustedCallbackSource) {
    const perIpRateLimit = perIpLimiter.consume(sourceIp ?? "unknown");
    if (!perIpRateLimit.allowed) {
      return NextResponse.json(
        { ok: false, message: "Too many callback requests." },
        {
          status: 429,
          headers: {
            "Retry-After": String(perIpRateLimit.retryAfterSeconds),
          },
        },
      );
    }

    const globalRateLimit = globalLimiter.consume("global");
    if (!globalRateLimit.allowed) {
      return NextResponse.json(
        { ok: false, message: "Callback endpoint is rate limited." },
        {
          status: 429,
          headers: {
            "Retry-After": String(globalRateLimit.retryAfterSeconds),
          },
        },
      );
    }
  }

  const rawPayload = await request.text();

  const result = await handleMaibCallback({
    rawPayload,
    sourceIp,
    contentType: request.headers.get("content-type"),
  });

  return NextResponse.json(
    {
      ok: result.ok,
      message: "message" in result ? result.message : undefined,
      outcome: "outcome" in result ? result.outcome : undefined,
    },
    { status: result.status },
  );
}

export const GET = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
