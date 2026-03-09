type PaymentOperationsSummary = {
  activePendingCount: number;
  stalePendingCount: number;
  pendingWithoutCallbackCount: number;
  suspectPayments24h: number;
  invalidCallbacks24h: number;
  callbackIncidents24h: number;
};

type MaibOperationalAlertThresholds = {
  stalePendingCount: number;
  pendingWithoutCallbackCount: number;
  suspectPayments24h: number;
  invalidCallbacks24h: number;
  callbackIncidents24h: number;
};

type MaibOperationalAlert = {
  code:
    | "stale_pending_payments"
    | "pending_without_callback"
    | "suspect_payments_spike"
    | "invalid_callbacks_spike"
    | "callback_incidents_spike";
  severity: "warning" | "critical";
  title: string;
  message: string;
  value: number;
  threshold: number;
};

const parsePositiveInteger = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

export const getMaibOperationalAlertThresholds =
  (): MaibOperationalAlertThresholds => ({
    stalePendingCount: parsePositiveInteger(
      process.env.MAIB_ALERT_STALE_PENDING_COUNT,
      1,
    ),
    pendingWithoutCallbackCount: parsePositiveInteger(
      process.env.MAIB_ALERT_PENDING_WITHOUT_CALLBACK_COUNT,
      1,
    ),
    suspectPayments24h: parsePositiveInteger(
      process.env.MAIB_ALERT_SUSPECT_PAYMENTS_24H,
      1,
    ),
    invalidCallbacks24h: parsePositiveInteger(
      process.env.MAIB_ALERT_INVALID_CALLBACKS_24H,
      3,
    ),
    callbackIncidents24h: parsePositiveInteger(
      process.env.MAIB_ALERT_CALLBACK_INCIDENTS_24H,
      5,
    ),
  });

export const evaluateMaibOperationalAlerts = (
  summary: PaymentOperationsSummary,
  thresholds = getMaibOperationalAlertThresholds(),
): MaibOperationalAlert[] => {
  const alerts: MaibOperationalAlert[] = [];

  if (summary.stalePendingCount >= thresholds.stalePendingCount) {
    alerts.push({
      code: "stale_pending_payments",
      severity: "critical",
      title: "Plăți pending prea vechi",
      message:
        "Există plăți MAIB rămase pending peste fereastra operațională definită.",
      value: summary.stalePendingCount,
      threshold: thresholds.stalePendingCount,
    });
  }

  if (
    summary.pendingWithoutCallbackCount >= thresholds.pendingWithoutCallbackCount
  ) {
    alerts.push({
      code: "pending_without_callback",
      severity: "critical",
      title: "Plăți fără callback",
      message:
        "Există plăți active care nu au primit încă niciun callback valid de la MAIB.",
      value: summary.pendingWithoutCallbackCount,
      threshold: thresholds.pendingWithoutCallbackCount,
    });
  }

  if (summary.suspectPayments24h >= thresholds.suspectPayments24h) {
    alerts.push({
      code: "suspect_payments_spike",
      severity: "warning",
      title: "Creștere plăți suspecte",
      message:
        "Numărul de plăți marcate suspecte în ultimele 24h a depășit pragul configurat.",
      value: summary.suspectPayments24h,
      threshold: thresholds.suspectPayments24h,
    });
  }

  if (summary.invalidCallbacks24h >= thresholds.invalidCallbacks24h) {
    alerts.push({
      code: "invalid_callbacks_spike",
      severity: "warning",
      title: "Callback-uri invalide",
      message:
        "Au fost detectate prea multe callback-uri cu semnătură invalidă în ultimele 24h.",
      value: summary.invalidCallbacks24h,
      threshold: thresholds.invalidCallbacks24h,
    });
  }

  if (summary.callbackIncidents24h >= thresholds.callbackIncidents24h) {
    alerts.push({
      code: "callback_incidents_spike",
      severity: "warning",
      title: "Incidente pe callback",
      message:
        "Incidentele de tip IP neautorizat, payload invalid sau plată negăsită au depășit pragul configurat.",
      value: summary.callbackIncidents24h,
      threshold: thresholds.callbackIncidents24h,
    });
  }

  return alerts;
};

export const logMaibOperationalEvent = (args: {
  event: string;
  severity?: "info" | "warn" | "error";
  meta?: Record<string, unknown>;
}) => {
  const payload = {
    source: "maib-ops",
    event: args.event,
    severity: args.severity ?? "info",
    at: new Date().toISOString(),
    ...(args.meta ?? {}),
  };

  if (args.severity === "error") {
    console.error(payload);
    return;
  }

  if (args.severity === "warn") {
    console.warn(payload);
    return;
  }

  console.info(payload);
};

export const sendMaibOperationalAlerts = async (args: {
  summary: PaymentOperationsSummary;
  alerts: MaibOperationalAlert[];
  source: "ops-check" | "manual";
}) => {
  const webhookUrl = process.env.MAIB_ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl || args.alerts.length === 0) {
    return { delivered: false as const };
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      source: args.source,
      generatedAt: new Date().toISOString(),
      alerts: args.alerts,
      summary: args.summary,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Webhook alert failed with status ${response.status}.`);
  }

  return { delivered: true as const };
};

export type { PaymentOperationsSummary, MaibOperationalAlert, MaibOperationalAlertThresholds };
