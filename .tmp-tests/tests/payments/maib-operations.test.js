"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const maib_operations_1 = require("../../src/lib/payments/maib-operations");
(0, node_test_1.default)("evaluateMaibOperationalAlerts raises alerts when thresholds are exceeded", () => {
    const alerts = (0, maib_operations_1.evaluateMaibOperationalAlerts)({
        activePendingCount: 4,
        stalePendingCount: 2,
        pendingWithoutCallbackCount: 1,
        suspectPayments24h: 3,
        invalidCallbacks24h: 4,
        callbackIncidents24h: 6,
    }, {
        stalePendingCount: 1,
        pendingWithoutCallbackCount: 1,
        suspectPayments24h: 1,
        invalidCallbacks24h: 3,
        callbackIncidents24h: 5,
    });
    strict_1.default.deepEqual(alerts.map((alert) => alert.code), [
        "stale_pending_payments",
        "pending_without_callback",
        "suspect_payments_spike",
        "invalid_callbacks_spike",
        "callback_incidents_spike",
    ]);
});
(0, node_test_1.default)("evaluateMaibOperationalAlerts stays quiet under thresholds", () => {
    const alerts = (0, maib_operations_1.evaluateMaibOperationalAlerts)({
        activePendingCount: 1,
        stalePendingCount: 0,
        pendingWithoutCallbackCount: 0,
        suspectPayments24h: 0,
        invalidCallbacks24h: 0,
        callbackIncidents24h: 0,
    }, {
        stalePendingCount: 1,
        pendingWithoutCallbackCount: 1,
        suspectPayments24h: 1,
        invalidCallbacks24h: 1,
        callbackIncidents24h: 1,
    });
    strict_1.default.equal(alerts.length, 0);
});
