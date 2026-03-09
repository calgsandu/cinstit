"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const payment_confirmation_1 = require("../../src/lib/notifications/payment-confirmation");
(0, node_test_1.default)("buildPaymentConfirmationEmail includes order, amount and item lines", () => {
    const email = (0, payment_confirmation_1.buildPaymentConfirmationEmail)({
        to: "client@example.com",
        orderPublicId: "cmd-123",
        amount: 250,
        currency: "MDL",
        paidAt: "2026-03-09T10:15:00.000Z",
        items: [
            {
                name: "Masina de spalat",
                quantity: 1,
                unitPrice: 250,
                lineTotal: 250,
            },
        ],
    });
    strict_1.default.match(email.subject, /cmd-123/);
    strict_1.default.match(email.text, /Comanda: cmd-123/);
    strict_1.default.match(email.text, /Masina de spalat/);
    strict_1.default.match(email.html, /Comanda cmd-123 a fost achitata/);
});
