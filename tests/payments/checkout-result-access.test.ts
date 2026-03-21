import assert from "node:assert/strict";
import test from "node:test";
import {
  createCheckoutResultAccessToken,
  verifyCheckoutResultAccessToken,
} from "../../src/lib/payments/checkout-result-access";

const withPaymentResultSecret = (secret: string, run: () => void) => {
  const env = process.env as Record<string, string | undefined>;
  const previousExplicit = process.env.PAYMENT_RESULT_TOKEN_SECRET;
  const previousAuth = process.env.AUTH_SESSION_SECRET;

  env.PAYMENT_RESULT_TOKEN_SECRET = secret;
  env.AUTH_SESSION_SECRET = "";

  try {
    run();
  } finally {
    if (previousExplicit === undefined) {
      delete env.PAYMENT_RESULT_TOKEN_SECRET;
    } else {
      env.PAYMENT_RESULT_TOKEN_SECRET = previousExplicit;
    }

    if (previousAuth === undefined) {
      delete env.AUTH_SESSION_SECRET;
    } else {
      env.AUTH_SESSION_SECRET = previousAuth;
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

test("checkout result access requires a dedicated payment secret outside development", () => {
  const env = process.env as Record<string, string | undefined>;
  const previousExplicit = process.env.PAYMENT_RESULT_TOKEN_SECRET;
  const previousAuth = process.env.AUTH_SESSION_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;

  delete env.PAYMENT_RESULT_TOKEN_SECRET;
  env.AUTH_SESSION_SECRET = "fallback-should-not-be-used";
  env.NODE_ENV = "test";

  try {
    assert.throws(
      () =>
        createCheckoutResultAccessToken({
          paymentId: 9,
          orderPublicId: "8f7ff7cf-5f84-4d35-aa15-f7e84c904c6e",
          paymentCreatedAt: "2026-03-09T10:17:00.000Z",
        }),
      /PAYMENT_RESULT_TOKEN_SECRET/,
    );
  } finally {
    if (previousExplicit === undefined) {
      delete env.PAYMENT_RESULT_TOKEN_SECRET;
    } else {
      env.PAYMENT_RESULT_TOKEN_SECRET = previousExplicit;
    }

    if (previousAuth === undefined) {
      delete env.AUTH_SESSION_SECRET;
    } else {
      env.AUTH_SESSION_SECRET = previousAuth;
    }

    if (previousNodeEnv === undefined) {
      delete env.NODE_ENV;
    } else {
      env.NODE_ENV = previousNodeEnv;
    }
  }
});
