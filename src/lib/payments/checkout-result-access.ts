import { createHmac } from "node:crypto";
import { constantTimeEquals } from "../security/constant-time";

const CHECKOUT_RESULT_ACCESS_TOKEN_VERSION = "v1";

type CheckoutResultAccessInput = {
  paymentId: number;
  orderPublicId: string;
  paymentCreatedAt: string | null;
};

const getCheckoutResultAccessSecret = () => {
  const explicit =
    process.env.PAYMENT_RESULT_TOKEN_SECRET?.trim() ||
    process.env.AUTH_SESSION_SECRET?.trim();
  if (explicit) {
    return explicit;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Lipsește secretul pentru rezultatul checkout-ului. Setează PAYMENT_RESULT_TOKEN_SECRET sau AUTH_SESSION_SECRET.",
    );
  }

  return process.env.DATABASE_URL?.trim() || "dev-payment-result-secret";
};

const buildTokenPayload = (input: CheckoutResultAccessInput) =>
  [
    CHECKOUT_RESULT_ACCESS_TOKEN_VERSION,
    String(input.paymentId),
    input.orderPublicId,
    input.paymentCreatedAt ?? "",
  ].join(":");

const computeTokenSignature = (input: CheckoutResultAccessInput) =>
  createHmac("sha256", getCheckoutResultAccessSecret())
    .update(buildTokenPayload(input))
    .digest("base64url");

export const createCheckoutResultAccessToken = (input: CheckoutResultAccessInput) =>
  `${CHECKOUT_RESULT_ACCESS_TOKEN_VERSION}.${computeTokenSignature(input)}`;

export const verifyCheckoutResultAccessToken = (
  token: string | null | undefined,
  input: CheckoutResultAccessInput,
) => {
  const normalized = token?.trim();
  if (!normalized) {
    return false;
  }

  const [version, signature, ...rest] = normalized.split(".");
  if (
    version !== CHECKOUT_RESULT_ACCESS_TOKEN_VERSION ||
    !signature ||
    rest.length > 0
  ) {
    return false;
  }

  return constantTimeEquals(signature, computeTokenSignature(input));
};
