"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const checkout_result_access_1 = require("../../src/lib/payments/checkout-result-access");
const withPaymentResultSecret = (secret, run) => {
    const previousExplicit = process.env.PAYMENT_RESULT_TOKEN_SECRET;
    const previousAuth = process.env.AUTH_SESSION_SECRET;
    process.env.PAYMENT_RESULT_TOKEN_SECRET = secret;
    process.env.AUTH_SESSION_SECRET = "";
    try {
        run();
    }
    finally {
        if (previousExplicit === undefined) {
            delete process.env.PAYMENT_RESULT_TOKEN_SECRET;
        }
        else {
            process.env.PAYMENT_RESULT_TOKEN_SECRET = previousExplicit;
        }
        if (previousAuth === undefined) {
            delete process.env.AUTH_SESSION_SECRET;
        }
        else {
            process.env.AUTH_SESSION_SECRET = previousAuth;
        }
    }
};
(0, node_test_1.default)("checkout result access tokens validate only for the matching payment payload", () => {
    withPaymentResultSecret("payments-result-secret", () => {
        const token = (0, checkout_result_access_1.createCheckoutResultAccessToken)({
            paymentId: 42,
            orderPublicId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
            paymentCreatedAt: "2026-03-09T10:15:00.000Z",
        });
        strict_1.default.equal((0, checkout_result_access_1.verifyCheckoutResultAccessToken)(token, {
            paymentId: 42,
            orderPublicId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
            paymentCreatedAt: "2026-03-09T10:15:00.000Z",
        }), true);
        strict_1.default.equal((0, checkout_result_access_1.verifyCheckoutResultAccessToken)(token, {
            paymentId: 42,
            orderPublicId: "fb2d465e-24c1-4664-82fb-8ef49c2aa159",
            paymentCreatedAt: "2026-03-09T10:15:00.000Z",
        }), false);
    });
});
(0, node_test_1.default)("checkout result access tokens reject malformed or tampered values", () => {
    withPaymentResultSecret("payments-result-secret", () => {
        const token = (0, checkout_result_access_1.createCheckoutResultAccessToken)({
            paymentId: 7,
            orderPublicId: "e3dc221a-9123-47fa-a5b4-ae60e3431a8a",
            paymentCreatedAt: "2026-03-09T10:16:00.000Z",
        });
        strict_1.default.equal((0, checkout_result_access_1.verifyCheckoutResultAccessToken)(`${token}x`, {
            paymentId: 7,
            orderPublicId: "e3dc221a-9123-47fa-a5b4-ae60e3431a8a",
            paymentCreatedAt: "2026-03-09T10:16:00.000Z",
        }), false);
        strict_1.default.equal((0, checkout_result_access_1.verifyCheckoutResultAccessToken)("v2.invalid", {
            paymentId: 7,
            orderPublicId: "e3dc221a-9123-47fa-a5b4-ae60e3431a8a",
            paymentCreatedAt: "2026-03-09T10:16:00.000Z",
        }), false);
    });
});
