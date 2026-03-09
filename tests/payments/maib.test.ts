import assert from "node:assert/strict";
import test from "node:test";
import {
  assessMaibRefundEligibility,
  assessMaibPaymentMatch,
  createMaibSignature,
  getMaibCallbackAcknowledgement,
  getMaibCallbackIpPolicy,
  hashMaibSignatureForStorage,
  isAllowedMaibCallbackIp,
  isAllowedMaibPayUrl,
  isRetryableMaibEventProcessingNote,
  isSuccessfulMaibRefundStatus,
  parseMaibCallbackPayload,
  serializeMaibPayloadForStorage,
  shouldReleaseReservationForMaibFailure,
  shouldIgnoreMaibStatusRegression,
  validateCreateMaibDirectPaymentInput,
  verifyMaibSignature,
  type MaibCallbackPayload,
} from "../../src/lib/payments/maib";

const signatureKey = "8508706b-3454-4733-8295-56e617c4abcf";

const buildCallbackPayload = (): MaibCallbackPayload => {
  const result = {
    payId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
    orderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    status: "OK" as const,
    statusCode: "000",
    statusMessage: "Approved",
    threeDs: "AUTHENTICATED" as const,
    rrn: "331711380059",
    approval: "327593",
    cardNumber: "510218******1124",
    amount: 10.25,
    currency: "MDL" as const,
  };

  return {
    result,
    signature: createMaibSignature(result, signatureKey),
  };
};

test("verifyMaibSignature accepts valid signatures and rejects invalid ones", () => {
  const payload = buildCallbackPayload();

  assert.equal(verifyMaibSignature(payload, signatureKey), true);
  assert.equal(
    verifyMaibSignature({ ...payload, signature: "invalid-signature" }, signatureKey),
    false,
  );
});

test("parseMaibCallbackPayload rejects unknown gateway status", () => {
  const payload = buildCallbackPayload();

  assert.throws(() =>
    parseMaibCallbackPayload({
      ...payload,
      result: {
        ...payload.result,
        status: "SOMETHING_NEW",
      },
    }),
  );
});

test("parseMaibCallbackPayload rejects unknown currency", () => {
  const payload = buildCallbackPayload();

  assert.throws(() =>
    parseMaibCallbackPayload({
      ...payload,
      result: {
        ...payload.result,
        currency: "RON",
      },
    }),
  );
});

test("assessMaibPaymentMatch flags amount and currency mismatches", () => {
  assert.equal(
    assessMaibPaymentMatch({
      expectedAmount: 10.25,
      expectedCurrency: "MDL",
      expectedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
      receivedAmount: 10.25,
      receivedCurrency: "MDL",
      receivedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    }).shouldFlagMismatch,
    false,
  );

  assert.equal(
    assessMaibPaymentMatch({
      expectedAmount: 10.25,
      expectedCurrency: "MDL",
      expectedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
      receivedAmount: 11.25,
      receivedCurrency: "MDL",
      receivedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    }).shouldFlagMismatch,
    true,
  );

  assert.equal(
    assessMaibPaymentMatch({
      expectedAmount: 10.25,
      expectedCurrency: "MDL",
      expectedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
      receivedAmount: 10.25,
      receivedCurrency: "EUR",
      receivedOrderId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
    }).shouldFlagMismatch,
    true,
  );
});

test("shouldIgnoreMaibStatusRegression stops out-of-order downgrade after success", () => {
  assert.equal(
    shouldIgnoreMaibStatusRegression({
      currentStatus: "reusita",
      nextStatus: "esuat",
    }),
    true,
  );

  assert.equal(
    shouldIgnoreMaibStatusRegression({
      currentStatus: "in_asteptare",
      nextStatus: "reusita",
    }),
    false,
  );
});

test("callback IP policy is fail-closed when enforced", () => {
  const previousPolicy = process.env.MAIB_CALLBACK_IP_POLICY;
  process.env.MAIB_CALLBACK_IP_POLICY = "enforce";

  try {
    assert.equal(getMaibCallbackIpPolicy(), "enforce");
    assert.equal(
      isAllowedMaibCallbackIp({
        sourceIp: null,
        policy: "enforce",
        allowedIps: ["91.250.245.70"],
      }),
      false,
    );
    assert.equal(
      isAllowedMaibCallbackIp({
        sourceIp: "91.250.245.70",
        policy: "enforce",
        allowedIps: ["91.250.245.70"],
      }),
      true,
    );
  } finally {
    if (previousPolicy === undefined) {
      delete process.env.MAIB_CALLBACK_IP_POLICY;
    } else {
      process.env.MAIB_CALLBACK_IP_POLICY = previousPolicy;
    }
  }
});

test("serializeMaibPayloadForStorage redacts sensitive fields", () => {
  const stored = serializeMaibPayloadForStorage({
    signature: "raw-signature",
    email: "client@example.com",
    phone: "+37369123456",
    result: {
      status: "OK",
      amount: 10.25,
    },
  });

  const parsed = JSON.parse(stored) as {
    payloadHash: string;
    data: {
      signature: string;
      email: string;
      phone: string;
      result: { status: string; amount: number };
    };
  };

  assert.ok(parsed.payloadHash);
  assert.notEqual(parsed.data.signature, "raw-signature");
  assert.equal(parsed.data.signature, `[redacted:${hashMaibSignatureForStorage("raw-signature")}]`);
  assert.equal(parsed.data.email, "cl****@example.com");
  assert.match(parsed.data.phone, /^\+37\*+56$/);
  assert.equal(parsed.data.result.status, "OK");
});

test("assessMaibRefundEligibility allows successful payments and blocks duplicate refunds", () => {
  const eligible = assessMaibRefundEligibility({
    providerPayId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
    paymentStatus: "reusita",
    paymentAmount: 10.25,
  });

  assert.equal(eligible.eligible, true);
  assert.equal(eligible.refundAmount, 10.25);

  const alreadyRefunded = assessMaibRefundEligibility({
    providerPayId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
    paymentStatus: "rambursata",
    paymentAmount: 10.25,
  });

  assert.equal(alreadyRefunded.eligible, false);
  assert.equal(alreadyRefunded.reason, "already_refunded");
});

test("assessMaibRefundEligibility rejects refund amounts that exceed the paid amount", () => {
  const result = assessMaibRefundEligibility({
    providerPayId: "f16a9006-128a-46bc-8e2a-77a6ee99df75",
    paymentStatus: "reusita",
    paymentAmount: 10.25,
    requestedAmount: 11,
  });

  assert.equal(result.eligible, false);
  assert.equal(result.reason, "refund_amount_exceeds_payment");
});

test("getMaibCallbackAcknowledgement absorbs durably persisted suspect callback outcomes", () => {
  assert.deepEqual(
    getMaibCallbackAcknowledgement({
      status: "reusita",
      note: "paid",
    }),
    { ok: true, status: 200, message: null },
  );

  assert.deepEqual(
    getMaibCallbackAcknowledgement({
      status: "suspecta",
      note: "payment_not_found",
    }),
    {
      ok: false,
      status: 503,
      message: "Plata nu a putut fi reconciliata local.",
    },
  );

  assert.deepEqual(
    getMaibCallbackAcknowledgement({
      status: "suspecta",
      note: "mismatch",
    }),
    { ok: true, status: 200, message: null },
  );

  assert.deepEqual(
    getMaibCallbackAcknowledgement({
      status: "suspecta",
      note: "terminal_conflict",
    }),
    { ok: true, status: 200, message: null },
  );

  assert.deepEqual(
    getMaibCallbackAcknowledgement({
      status: "suspecta",
      note: "provider_pay_id_conflict",
    }),
    { ok: true, status: 200, message: null },
  );

  assert.deepEqual(
    getMaibCallbackAcknowledgement({
      status: "reusita",
      note: "duplicate_event",
    }),
    { ok: true, status: 200, message: null },
  );
});

test("isRetryableMaibEventProcessingNote only keeps unresolved callback outcomes retryable", () => {
  assert.equal(isRetryableMaibEventProcessingNote("payment_not_found"), true);
  assert.equal(isRetryableMaibEventProcessingNote("mismatch"), false);
  assert.equal(isRetryableMaibEventProcessingNote("terminal_conflict"), false);
  assert.equal(isRetryableMaibEventProcessingNote("duplicate_event"), false);
  assert.equal(isRetryableMaibEventProcessingNote(null), false);
});

test("isSuccessfulMaibRefundStatus only accepts OK refund responses", () => {
  assert.equal(isSuccessfulMaibRefundStatus("OK"), true);
  assert.equal(isSuccessfulMaibRefundStatus("REVERSED"), false);
});

test("isAllowedMaibPayUrl only accepts MAIB hosted checkout URLs", () => {
  assert.equal(
    isAllowedMaibPayUrl({
      payUrl: "https://maib.ecommerce.md/pay/123",
    }),
    true,
  );

  assert.equal(
    isAllowedMaibPayUrl({
      payUrl: "https://checkout.example.com/pay/123",
    }),
    false,
  );
});

test("validateCreateMaibDirectPaymentInput enforces MAIB payload limits", () => {
  const valid = validateCreateMaibDirectPaymentInput({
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

  assert.equal(valid.items?.length, 1);

  assert.throws(() =>
    validateCreateMaibDirectPaymentInput({
      ...valid,
      email: "avery.long.customer.email.address.that.breaks.maib@example.com",
    }),
  );

  assert.throws(() =>
    validateCreateMaibDirectPaymentInput({
      ...valid,
      items: Array.from({ length: 51 }, (_, index) => ({
        id: String(index + 1),
        name: `Produs ${index + 1}`,
        price: 1,
        quantity: 1,
      })),
    }),
  );
});

test("shouldReleaseReservationForMaibFailure treats MAIB pay semantic failures as deterministic", () => {
  assert.equal(
    shouldReleaseReservationForMaibFailure({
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
    }),
    true,
  );

  assert.equal(
    shouldReleaseReservationForMaibFailure({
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
    }),
    false,
  );

  assert.equal(
    shouldReleaseReservationForMaibFailure({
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
    }),
    true,
  );
});
