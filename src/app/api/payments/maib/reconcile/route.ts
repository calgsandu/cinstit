import { NextResponse } from "next/server";
import { constantTimeEquals } from "@/lib/security/constant-time";
import { runPendingPaymentsReconciliation } from "@/features/commerce/server";

export const dynamic = "force-dynamic";

const isAuthorized = (request: Request) => {
  const secret = process.env.MAIB_RECONCILE_SECRET?.trim();
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const direct = request.headers.get("x-reconcile-secret")?.trim();
  return constantTimeEquals(bearer, secret) || constantTimeEquals(direct, secret);
};

const methodNotAllowed = () =>
  NextResponse.json({ ok: false, message: "Method not allowed." }, { status: 405 });

const run = async (request: Request) => {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  const url = new URL(request.url);
  const limitParam = Number(url.searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 100) : 20;
  const results = await runPendingPaymentsReconciliation(limit);

  return NextResponse.json({
    ok: true,
    count: results.length,
    results,
  });
};

export const GET = run;
export const POST = run;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
