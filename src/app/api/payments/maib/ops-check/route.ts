import { NextResponse } from "next/server";
import {
  evaluateMaibOperationalAlerts,
  getMaibOperationalAlertThresholds,
  logMaibOperationalEvent,
  sendMaibOperationalAlerts,
} from "@/lib/payments/maib-operations";
import { constantTimeEquals } from "@/lib/security/constant-time";
import { getAdminPaymentOperationsData } from "@/lib/services/admin-payment-operations";

export const dynamic = "force-dynamic";

const getOperationsSecret = () =>
  process.env.MAIB_OPERATIONS_SECRET?.trim() ??
  process.env.MAIB_RECONCILE_SECRET?.trim() ??
  null;

const isAuthorized = (request: Request) => {
  const secret = getOperationsSecret();
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const direct = request.headers.get("x-ops-secret")?.trim();
  return constantTimeEquals(bearer, secret) || constantTimeEquals(direct, secret);
};

const methodNotAllowed = () =>
  NextResponse.json({ ok: false, message: "Method not allowed." }, { status: 405 });

const buildResponse = async (notify: boolean) => {
  const data = await getAdminPaymentOperationsData();
  const thresholds = getMaibOperationalAlertThresholds();
  const alerts = evaluateMaibOperationalAlerts(data.summary, thresholds);

  let delivered = false;
  if (notify && alerts.length > 0) {
    try {
      const result = await sendMaibOperationalAlerts({
        summary: data.summary,
        alerts,
        source: "ops-check",
      });
      delivered = result.delivered;
    } catch (error) {
      logMaibOperationalEvent({
        event: "ops_check_alert_delivery_failed",
        severity: "error",
        meta: {
          message: error instanceof Error ? error.message : "unknown_error",
          alertsCount: alerts.length,
        },
      });
      throw error;
    }
  }

  return NextResponse.json({
    ok: true,
    generatedAt: data.generatedAt,
    thresholds,
    summary: data.summary,
    alerts,
    delivered,
  });
};

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  return buildResponse(false);
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  return buildResponse(true);
}

export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
