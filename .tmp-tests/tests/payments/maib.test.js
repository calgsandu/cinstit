"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const maib_1 = require("../../src/lib/payments/maib");
const signatureKey = "8508706b-3454-4733-8295-56e617c4abcf";
const buildCallbackPayload = () => {
    const result = {
        payId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
        orderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
        status: "OK",
        statusCode: "000",
        statusMessage: "Approved",
        threeDs: "AUTHENTICATED",
        rrn: "331711380059",
        approval: "327593",
        cardNumber: "510218******1124",
        amount: 10.25,
        currency: "MDL",
    };
    return {
        result,
        signature: (0, maib_1.createMaibSignature)(result, signatureKey),
    };
};
(0, node_test_1.default)("verifyMaibSignature accepts valid signatures and rejects invalid ones", () => {
    const payload = buildCallbackPayload();
    strict_1.default.equal((0, maib_1.verifyMaibSignature)(payload, signatureKey), true);
    strict_1.default.equal((0, maib_1.verifyMaibSignature)({ ...payload, signature: "invalid-signature" }, signatureKey), false);
});
(0, node_test_1.default)("parseMaibCallbackPayload rejects unknown gateway status", () => {
    const payload = buildCallbackPayload();
    strict_1.default.throws(() => (0, maib_1.parseMaibCallbackPayload)({
        ...payload,
        result: {
            ...payload.result,
            status: "SOMETHING_NEW",
        },
    }));
});
(0, node_test_1.default)("parseMaibCallbackPayload rejects unknown currency", () => {
    const payload = buildCallbackPayload();
    strict_1.default.throws(() => (0, maib_1.parseMaibCallbackPayload)({
        ...payload,
        result: {
            ...payload.result,
            currency: "RON",
        },
    }));
});
(0, node_test_1.default)("assessMaibPaymentMatch flags amount and currency mismatches", () => {
    strict_1.default.equal((0, maib_1.assessMaibPaymentMatch)({
        expectedAmount: 10.25,
        expectedCurrency: "MDL",
        expectedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
        receivedAmount: 10.25,
        receivedCurrency: "MDL",
        receivedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    }).shouldFlagMismatch, false);
    strict_1.default.equal((0, maib_1.assessMaibPaymentMatch)({
        expectedAmount: 10.25,
        expectedCurrency: "MDL",
        expectedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
        receivedAmount: 11.25,
        receivedCurrency: "MDL",
        receivedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    }).shouldFlagMismatch, true);
    strict_1.default.equal((0, maib_1.assessMaibPaymentMatch)({
        expectedAmount: 10.25,
        expectedCurrency: "MDL",
        expectedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
        receivedAmount: 10.25,
        receivedCurrency: "EUR",
        receivedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    }).shouldFlagMismatch, true);
});
(0, node_test_1.default)("shouldIgnoreMaibStatusRegression stops out-of-order downgrade after success", () => {
    strict_1.default.equal((0, maib_1.shouldIgnoreMaibStatusRegression)({
        currentStatus: "reusita",
        nextStatus: "esuat",
    }), true);
    strict_1.default.equal((0, maib_1.shouldIgnoreMaibStatusRegression)({
        currentStatus: "in_asteptare",
        nextStatus: "reusita",
    }), false);
});
(0, node_test_1.default)("callback IP policy is fail-closed when enforced", () => {
    const previousPolicy = process.env.MAIB_CALLBACK_IP_POLICY;
    process.env.MAIB_CALLBACK_IP_POLICY = "enforce";
    try {
        strict_1.default.equal((0, maib_1.getMaibCallbackIpPolicy)(), "enforce");
        strict_1.default.equal((0, maib_1.isAllowedMaibCallbackIp)({
            sourceIp: null,
            policy: "enforce",
            allowedIps: ["91.250.245.70"],
        }), false);
        strict_1.default.equal((0, maib_1.isAllowedMaibCallbackIp)({
            sourceIp: "91.250.245.70",
            policy: "enforce",
            allowedIps: ["91.250.245.70"],
        }), true);
    }
    finally {
        if (previousPolicy === undefined) {
            delete process.env.MAIB_CALLBACK_IP_POLICY;
        }
        else {
            process.env.MAIB_CALLBACK_IP_POLICY = previousPolicy;
        }
    }
});
(0, node_test_1.default)("serializeMaibPayloadForStorage redacts sensitive fields", () => {
    const stored = (0, maib_1.serializeMaibPayloadForStorage)({
        signature: "raw-signature",
        email: "client@example.com",
        phone: "+37369123456",
        result: {
            status: "OK",
            amount: 10.25,
        },
    });
    const parsed = JSON.parse(stored);
    strict_1.default.ok(parsed.payloadHash);
    strict_1.default.notEqual(parsed.data.signature, "raw-signature");
    strict_1.default.equal(parsed.data.signature, `[redacted:${(0, maib_1.hashMaibSignatureForStorage)("raw-signature")}]`);
    strict_1.default.equal(parsed.data.email, "cl****@example.com");
    strict_1.default.match(parsed.data.phone, /^\+37\*+56$/);
    strict_1.default.equal(parsed.data.result.status, "OK");
});
(0, node_test_1.default)("assessMaibRefundEligibility allows successful payments and blocks duplicate refunds", () => {
    const eligible = (0, maib_1.assessMaibRefundEligibility)({
        providerPayId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
        paymentStatus: "reusita",
        paymentAmount: 10.25,
    });
    strict_1.default.equal(eligible.eligible, true);
    strict_1.default.equal(eligible.refundAmount, 10.25);
    const alreadyRefunded = (0, maib_1.assessMaibRefundEligibility)({
        providerPayId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
        paymentStatus: "rambursata",
        paymentAmount: 10.25,
    });
    strict_1.default.equal(alreadyRefunded.eligible, false);
    strict_1.default.equal(alreadyRefunded.reason, "already_refunded");
});
(0, node_test_1.default)("assessMaibRefundEligibility rejects refund amounts that exceed the paid amount", () => {
    const result = (0, maib_1.assessMaibRefundEligibility)({
        providerPayId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
        paymentStatus: "reusita",
        paymentAmount: 10.25,
        requestedAmount: 11,
    });
    strict_1.default.equal(result.eligible, false);
    strict_1.default.equal(result.reason, "refund_amount_exceeds_payment");
});
(0, node_test_1.default)("getMaibCallbackAcknowledgement absorbs durably persisted suspect callback outcomes", () => {
    strict_1.default.deepEqual((0, maib_1.getMaibCallbackAcknowledgement)({
        status: "reusita",
        note: "paid",
    }), { ok: true, status: 200, message: null });
    strict_1.default.deepEqual((0, maib_1.getMaibCallbackAcknowledgement)({
        status: "suspecta",
        note: "payment_not_found",
    }), {
        ok: false,
        status: 503,
        message: "Plata nu a putut fi reconciliata local.",
    });
    strict_1.default.deepEqual((0, maib_1.getMaibCallbackAcknowledgement)({
        status: "suspecta",
        note: "mismatch",
    }), { ok: true, status: 200, message: null });
    strict_1.default.deepEqual((0, maib_1.getMaibCallbackAcknowledgement)({
        status: "suspecta",
        note: "terminal_conflict",
    }), { ok: true, status: 200, message: null });
    strict_1.default.deepEqual((0, maib_1.getMaibCallbackAcknowledgement)({
        status: "suspecta",
        note: "provider_pay_id_conflict",
    }), { ok: true, status: 200, message: null });
    strict_1.default.deepEqual((0, maib_1.getMaibCallbackAcknowledgement)({
        status: "reusita",
        note: "duplicate_event",
    }), { ok: true, status: 200, message: null });
});
(0, node_test_1.default)("isRetryableMaibEventProcessingNote only keeps unresolved callback outcomes retryable", () => {
    strict_1.default.equal((0, maib_1.isRetryableMaibEventProcessingNote)("payment_not_found"), true);
    strict_1.default.equal((0, maib_1.isRetryableMaibEventProcessingNote)("mismatch"), false);
    strict_1.default.equal((0, maib_1.isRetryableMaibEventProcessingNote)("terminal_conflict"), false);
    strict_1.default.equal((0, maib_1.isRetryableMaibEventProcessingNote)("duplicate_event"), false);
    strict_1.default.equal((0, maib_1.isRetryableMaibEventProcessingNote)(null), false);
});
(0, node_test_1.default)("isSuccessfulMaibRefundStatus only accepts OK refund responses", () => {
    strict_1.default.equal((0, maib_1.isSuccessfulMaibRefundStatus)("OK"), true);
    strict_1.default.equal((0, maib_1.isSuccessfulMaibRefundStatus)("REVERSED"), false);
});
(0, node_test_1.default)("isAllowedMaibPayUrl only accepts MAIB hosted checkout URLs", () => {
    strict_1.default.equal((0, maib_1.isAllowedMaibPayUrl)({
        payUrl: "https://maib.ecommerce.md/pay/123",
    }), true);
    strict_1.default.equal((0, maib_1.isAllowedMaibPayUrl)({
        payUrl: "https://checkout.example.com/pay/123",
    }), false);
});
(0, node_test_1.default)("validateCreateMaibDirectPaymentInput enforces MAIB payload limits", () => {
    const valid = (0, maib_1.validateCreateMaibDirectPaymentInput)({
        clientIp: "127.0.0.1",
        amount: 10.25,
        currency: "MDL",
        language: "ro",
        description: "Comanda test",
        clientName: "Client Test",
        email: "client@example.com",
        phone: "+37369123456",
        orderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
        delivery: 0,
        items: [
            {
                id: "1",
                name: "Produs",
                price: 10.25,
                quantity: 1,
            },
        ],
        callbackUrl: "https://example.com/api/payments/maib/callback",
        okUrl: "https://example.com/checkout/rezultat?state=success",
        failUrl: "https://example.com/checkout/rezultat?state=failed",
    });
    strict_1.default.equal(valid.items?.length, 1);
    strict_1.default.throws(() => (0, maib_1.validateCreateMaibDirectPaymentInput)({
        ...valid,
        email: "avery.long.customer.email.address.that.breaks.maib@example.com",
    }));
    strict_1.default.throws(() => (0, maib_1.validateCreateMaibDirectPaymentInput)({
        ...valid,
        items: Array.from({ length: 51 }, (_, index) => ({
            id: String(index + 1),
            name: `Produs ${index + 1}`,
            price: 1,
            quantity: 1,
        })),
    }));
});
(0, node_test_1.default)("shouldReleaseReservationForMaibFailure treats MAIB pay semantic failures as deterministic", () => {
    strict_1.default.equal((0, maib_1.shouldReleaseReservationForMaibFailure)({
        path: "/pay",
        httpStatus: 200,
        payload: {
            ok: false,
            errors: [
                {
                    errorCode: "VALIDATION_ERROR",
                    errorMessage: "Invalid order data",
                },
            ],
        },
    }), true);
    strict_1.default.equal((0, maib_1.shouldReleaseReservationForMaibFailure)({
        path: "/refund",
        httpStatus: 200,
        payload: {
            ok: false,
            errors: [
                {
                    errorCode: "REFUND_FAILED",
                    errorMessage: "Refund not allowed",
                },
            ],
        },
    }), false);
    strict_1.default.equal((0, maib_1.shouldReleaseReservationForMaibFailure)({
        path: "/pay",
        httpStatus: 401,
        payload: {
            ok: false,
            errors: [
                {
                    errorCode: "UNAUTHORIZED",
                    errorMessage: "Unauthorized",
                },
            ],
        },
    }), true);
});
