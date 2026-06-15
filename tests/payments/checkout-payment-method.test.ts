import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAppliedCartReward,
  buildCheckoutRewardSummary,
  buildRewardCartUrl,
  buildRewardCheckoutUrl,
  estimateGameRewardDiscount,
  resolveEffectiveCheckoutPaymentMethod,
} from "../../src/lib/payments/checkout-payment-method";

test("zero-total checkout always uses cash on delivery instead of card", () => {
  assert.equal(
    resolveEffectiveCheckoutPaymentMethod({
      requestedPaymentMethod: "card",
      finalTotal: 0,
    }),
    "cash_on_delivery",
  );
});

test("positive-total checkout preserves the requested payment method", () => {
  assert.equal(
    resolveEffectiveCheckoutPaymentMethod({
      requestedPaymentMethod: "card",
      finalTotal: 0.01,
    }),
    "card",
  );
  assert.equal(
    resolveEffectiveCheckoutPaymentMethod({
      requestedPaymentMethod: "cash_on_delivery",
      finalTotal: 100,
    }),
    "cash_on_delivery",
  );
});

test("game reward discount estimates are capped at the cart subtotal", () => {
  assert.equal(
    estimateGameRewardDiscount({
      rewardType: "discount_fix",
      aplicaPe: "toate",
      rewardValue: "500",
      rewardVariantIds: [],
      subtotal: 120,
      items: [],
    }),
    120,
  );

  assert.equal(
    estimateGameRewardDiscount({
      rewardType: "produs",
      aplicaPe: "produse",
      rewardValue: null,
      rewardVariantIds: [7],
      subtotal: 120,
      items: [
        { variantId: 7, unitPrice: 120, lineTotal: 120 },
        { variantId: 9, unitPrice: 30, lineTotal: 30 },
      ],
    }),
    120,
  );
});

test("product-scoped percent applies only to the targeted product lines", () => {
  assert.equal(
    estimateGameRewardDiscount({
      rewardType: "discount_procent",
      aplicaPe: "produse",
      rewardValue: "50",
      rewardVariantIds: [7],
      subtotal: 150,
      items: [
        { variantId: 7, unitPrice: 100, lineTotal: 100 },
        { variantId: 9, unitPrice: 50, lineTotal: 50 },
      ],
    }),
    50,
  );
});

test("product reward without its product in cart has no estimated discount", () => {
  assert.equal(
    estimateGameRewardDiscount({
      rewardType: "produs",
      aplicaPe: "produse",
      rewardValue: null,
      rewardVariantIds: [7],
      subtotal: 120,
      items: [{ variantId: 9, unitPrice: 120, lineTotal: 120 }],
    }),
    0,
  );
});

test("checkout reward summary shows the discount and clamps the final total at zero", () => {
  assert.deepEqual(
    buildCheckoutRewardSummary({ subtotal: 150, discountValue: 40 }),
    {
      subtotal: 150,
      discountValue: 40,
      finalTotal: 110,
      isFreeOrder: false,
    },
  );
  assert.deepEqual(
    buildCheckoutRewardSummary({ subtotal: 150, discountValue: 200 }),
    {
      subtotal: 150,
      discountValue: 150,
      finalTotal: 0,
      isFreeOrder: true,
    },
  );
});

test("reward checkout URL safely encodes the selected code", () => {
  assert.equal(
    buildRewardCheckoutUrl("JOC-GIFT & FREE"),
    "/checkout?reward=JOC-GIFT+%26+FREE",
  );
});

test("reward cart URL safely preserves the selected code before checkout", () => {
  assert.equal(
    buildRewardCartUrl("JOC-GIFT & FREE"),
    "/cart?reward=JOC-GIFT+%26+FREE",
  );
});

test("applied cart reward includes code, free variant and final total", () => {
  assert.deepEqual(
    buildAppliedCartReward({
      code: "JOC-GIFT",
      label: "Gratuit: Cadou",
      rewardType: "produs",
      aplicaPe: "produse",
      rewardValue: null,
      rewardVariantIds: [7],
      subtotal: 120,
      items: [{ variantId: 7, unitPrice: 120, lineTotal: 120 }],
    }),
    {
      code: "JOC-GIFT",
      label: "Gratuit: Cadou",
      rewardType: "produs",
      rewardVariantIds: [7],
      discountValue: 120,
      finalTotal: 0,
      isFreeOrder: true,
    },
  );
});

test("product reward is not applied when its product is missing from cart", () => {
  assert.equal(
    buildAppliedCartReward({
      code: "JOC-GIFT",
      label: "Gratuit: Cadou",
      rewardType: "produs",
      aplicaPe: "produse",
      rewardValue: null,
      rewardVariantIds: [7],
      subtotal: 120,
      items: [{ variantId: 9, unitPrice: 120, lineTotal: 120 }],
    }),
    null,
  );
});

test("product reward discounts exactly one unit when cart quantity is greater than one", () => {
  assert.equal(
    estimateGameRewardDiscount({
      rewardType: "produs",
      aplicaPe: "produse",
      rewardValue: null,
      rewardVariantIds: [7],
      subtotal: 360,
      items: [{ variantId: 7, unitPrice: 120, lineTotal: 360 }],
    }),
    120,
  );
});
