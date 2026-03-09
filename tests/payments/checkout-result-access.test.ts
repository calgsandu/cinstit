import assert from "node:assert/strict";
import test from "node:test";
import {
  createCheckoutResultAccessToken,
  verifyCheckoutResultAccessToken,
} from "../../src/lib/payments/checkout-result-access";

const withPaymentResultSecret = (secret: string, run: () => void) => {
  const previousExplicit = process.env.PAYMENT_RESULT_TOKEN_SECRET;
  const previousAuth = process.env.AUTH_SESSION_SECRET;

  process.env.PAYMENT_RESULT_TOKEN_SECRET = secret;
  process.env.AUTH_SESSION_SECRET = "";

  try {
    run();
  } finally {
    if (previousExplicit === undefined) {
      delete process.env.PAYMENT_RESULT_TOKEN_SECRET;
    } else {
      process.env.PAYMENT_RESULT_TOKEN_SECRET = previousExplicit;
    }

    if (previousAuth === undefined) {
      delete process.env.AUTH_SESSION_SECRET;
    } else {
      process.env.AUTH_SESSION_SECRET = previousAuth;
    }
  }
};

test("checkout result access tokens validate only for the matching payment payload", () => {
  withPaymentResultSecret("payments-result-secret", () => {
    const token = createCheckoutResultAccessToken({
      paymentId: 42,
      orderPublicId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
      paymentCreatedAt: "2026-03-09T10:15:00.000Z",
    });

    assert.equal(
      verifyCheckoutResultAccessToken(token, {
        paymentId: 42,
        orderPublicId: "fb2d465e-24c1-4664-82fb-8ef49c2aa158",
        paymentCreatedAt: "2026-03-09T10:15:00.000Z",
      }),
      true,
    );

    assert.equal(
      verifyCheckoutResultAccessToken(token, {
        paymentId: 42,
        orderPublicId: "fb2d465e-24c1-4664-82fb-8ef49c2aa159",
        paymentCreatedAt: "2026-03-09T10:15:00.000Z",
      }),
      false,
    );
  });
});

test("checkout result access tokens reject malformed or tampered values", () => {
  withPaymentResultSecret("payments-result-secret", () => {
    const token = createCheckoutResultAccessToken({
      paymentId: 7,
      orderPublicId: "e3dc221a-9123-47fa-a5b4-ae60e3431a8a",
      paymentCreatedAt: "2026-03-09T10:16:00.000Z",
    });

    assert.equal(
      verifyCheckoutResultAccessToken(`${token}x`, {
        paymentId: 7,
        orderPublicId: "e3dc221a-9123-47fa-a5b4-ae60e3431a8a",
        paymentCreatedAt: "2026-03-09T10:16:00.000Z",
      }),
      false,
    );

    assert.equal(
      verifyCheckoutResultAccessToken("v2.invalid", {
        paymentId: 7,
        orderPublicId: "e3dc221a-9123-47fa-a5b4-ae60e3431a8a",
        paymentCreatedAt: "2026-03-09T10:16:00.000Z",
      }),
      false,
    );
  });
});
