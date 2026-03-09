import assert from "node:assert/strict";
import test from "node:test";
import { evaluateMaibOperationalAlerts } from "../../src/lib/payments/maib-operations";

test("evaluateMaibOperationalAlerts raises alerts when thresholds are exceeded", () => {
  const alerts = evaluateMaibOperationalAlerts(
    {
      activePendingCount: 4,
      stalePendingCount: 2,
      pendingWithoutCallbackCount: 1,
      suspectPayments24h: 3,
      invalidCallbacks24h: 4,
      callbackIncidents24h: 6,
    },
    {
      stalePendingCount: 1,
      pendingWithoutCallbackCount: 1,
      suspectPayments24h: 1,
      invalidCallbacks24h: 3,
      callbackIncidents24h: 5,
    },
  );

  assert.deepEqual(
    alerts.map((alert) => alert.code),
    [
      "stale_pending_payments",
      "pending_without_callback",
      "suspect_payments_spike",
      "invalid_callbacks_spike",
      "callback_incidents_spike",
    ],
  );
});

test("evaluateMaibOperationalAlerts stays quiet under thresholds", () => {
  const alerts = evaluateMaibOperationalAlerts(
    {
      activePendingCount: 1,
      stalePendingCount: 0,
      pendingWithoutCallbackCount: 0,
      suspectPayments24h: 0,
      invalidCallbacks24h: 0,
      callbackIncidents24h: 0,
    },
    {
      stalePendingCount: 1,
      pendingWithoutCallbackCount: 1,
      suspectPayments24h: 1,
      invalidCallbacks24h: 1,
      callbackIncidents24h: 1,
    },
  );

  assert.equal(alerts.length, 0);
});
