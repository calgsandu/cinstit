export type CheckoutPaymentMethod = "card" | "cash_on_delivery";

export const resolveEffectiveCheckoutPaymentMethod = (args: {
  requestedPaymentMethod: CheckoutPaymentMethod;
  finalTotal: number;
}): CheckoutPaymentMethod =>
  args.finalTotal <= 0 ? "cash_on_delivery" : args.requestedPaymentMethod;

export type RewardScope = "toate" | "produse";

export const estimateGameRewardDiscount = (args: {
  rewardType: "discount_procent" | "discount_fix" | "produs";
  aplicaPe: RewardScope;
  rewardValue: string | number | null;
  rewardVariantIds: number[];
  subtotal: number;
  items: Array<{ variantId: number; unitPrice: number; lineTotal: number }>;
}) => {
  const targetItems =
    args.aplicaPe === "produse"
      ? args.items.filter((i) => args.rewardVariantIds.includes(i.variantId))
      : args.items;
  // Baza reducerii: pe produse = doar liniile vizate; pe tot cosul = subtotalul.
  const base =
    args.aplicaPe === "produse"
      ? targetItems.reduce((sum, i) => sum + i.lineTotal, 0)
      : args.subtotal;

  let discount = 0;
  if (args.rewardType === "produs") {
    discount = targetItems.reduce((sum, i) => sum + i.unitPrice, 0);
  } else if (args.rewardType === "discount_procent") {
    discount = (base * Number(args.rewardValue ?? 0)) / 100;
  } else {
    discount = Math.min(Number(args.rewardValue ?? 0), base);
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
  aplicaPe: RewardScope;
  rewardValue: string | number | null;
  rewardVariantIds: number[];
  subtotal: number;
  items: Array<{ variantId: number; unitPrice: number; lineTotal: number }>;
}) => {
  const discountValue = estimateGameRewardDiscount(args);
  // Cand reducerea e legata de produse anume, trebuie sa existe macar unul in cos.
  const hasTarget =
    args.aplicaPe !== "produse" ||
    args.items.some((item) => args.rewardVariantIds.includes(item.variantId));
  if (discountValue <= 0 || !hasTarget) {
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
    rewardVariantIds: args.rewardVariantIds,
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
