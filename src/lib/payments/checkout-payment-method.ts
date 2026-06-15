export type CheckoutPaymentMethod = "card" | "cash_on_delivery";

export const resolveEffectiveCheckoutPaymentMethod = (args: {
  requestedPaymentMethod: CheckoutPaymentMethod;
  finalTotal: number;
}): CheckoutPaymentMethod =>
  args.finalTotal <= 0 ? "cash_on_delivery" : args.requestedPaymentMethod;

export const estimateGameRewardDiscount = (args: {
  rewardType: "discount_procent" | "discount_fix" | "produs";
  rewardValue: string | number | null;
  rewardVariantId: number | null;
  subtotal: number;
  items: Array<{ variantId: number; unitPrice: number; lineTotal: number }>;
}) => {
  let discount = 0;

  if (args.rewardType === "produs") {
    discount =
      args.items.find((item) => item.variantId === args.rewardVariantId)?.unitPrice ?? 0;
  } else if (args.rewardType === "discount_procent") {
    discount = (args.subtotal * Number(args.rewardValue ?? 0)) / 100;
  } else {
    discount = Number(args.rewardValue ?? 0);
  }

  return Math.max(0, Math.min(Number(discount.toFixed(2)), args.subtotal));
};

export const buildCheckoutRewardSummary = (args: {
  subtotal: number;
  discountValue?: number | null;
}) => {
  const subtotal = Math.max(0, Number(args.subtotal.toFixed(2)));
  const discountValue = Math.max(
    0,
    Math.min(Number((args.discountValue ?? 0).toFixed(2)), subtotal),
  );
  const finalTotal = Number((subtotal - discountValue).toFixed(2));

  return {
    subtotal,
    discountValue,
    finalTotal,
    isFreeOrder: subtotal > 0 && finalTotal <= 0,
  };
};

export const buildAppliedCartReward = (args: {
  code: string;
  label: string;
  rewardType: "discount_procent" | "discount_fix" | "produs";
  rewardValue: string | number | null;
  rewardVariantId: number | null;
  subtotal: number;
  items: Array<{ variantId: number; unitPrice: number; lineTotal: number }>;
}) => {
  const discountValue = estimateGameRewardDiscount(args);
  if (
    discountValue <= 0 ||
    (args.rewardType === "produs" &&
      !args.items.some((item) => item.variantId === args.rewardVariantId))
  ) {
    return null;
  }

  const summary = buildCheckoutRewardSummary({
    subtotal: args.subtotal,
    discountValue,
  });

  return {
    code: args.code.trim().toUpperCase(),
    label: args.label,
    rewardType: args.rewardType,
    rewardVariantId: args.rewardVariantId,
    discountValue: summary.discountValue,
    finalTotal: summary.finalTotal,
    isFreeOrder: summary.isFreeOrder,
  };
};

const buildRewardUrl = (pathname: "/cart" | "/checkout", rewardCode: string) => {
  const params = new URLSearchParams({ reward: rewardCode.trim().toUpperCase() });
  return `${pathname}?${params.toString()}`;
};

export const buildRewardCartUrl = (rewardCode: string) =>
  buildRewardUrl("/cart", rewardCode);

export const buildRewardCheckoutUrl = (rewardCode: string) =>
  buildRewardUrl("/checkout", rewardCode);
