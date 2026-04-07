import { createHmac } from "node:crypto";
import { constantTimeEquals } from "../security/constant-time";

const CHECKOUT_RESULT_ACCESS_TOKEN_VERSION = "v2";
const CHECKOUT_RESULT_ACCESS_TOKEN_LEGACY_VERSION = "v1";

type CheckoutResultAccessInput = {
  paymentId: number;
  orderPublicId: string;
  paymentCreatedAt: string | null;
  state?: string | null;
};

const getCheckoutResultAccessSecret = () => {
  const explicit = process.env.PAYMENT_RESULT_TOKEN_SECRET?.trim();
  if (explicit) {
    return explicit;
  }

  if (process.env.NODE_ENV !== "development") {
    throw new Error(
      "Lipsește secretul pentru rezultatul checkout-ului. Setează PAYMENT_RESULT_TOKEN_SECRET.",
    );
  }

  return process.env.DATABASE_URL?.trim() || "dev-payment-result-secret";
};

const buildTokenPayload = (
  input: CheckoutResultAccessInput,
  version = CHECKOUT_RESULT_ACCESS_TOKEN_VERSION,
) => {
  const payload = [
    version,
    String(input.paymentId),
    input.orderPublicId,
    input.paymentCreatedAt ?? "",
  ];

  if (version === CHECKOUT_RESULT_ACCESS_TOKEN_VERSION) {
    payload.push(input.state ?? "");
  }

  return payload.join(":");
};

const computeTokenSignature = (
  input: CheckoutResultAccessInput,
  version = CHECKOUT_RESULT_ACCESS_TOKEN_VERSION,
) =>
  createHmac("sha256", getCheckoutResultAccessSecret())
    .update(buildTokenPayload(input, version))
    .digest("base64url");

export const createCheckoutResultAccessToken = (input: CheckoutResultAccessInput) =>
  `${CHECKOUT_RESULT_ACCESS_TOKEN_VERSION}.${computeTokenSignature(input)}`;

export const isCheckoutResultAccessTokenStateBound = (
  token: string | null | undefined,
) => token?.trim().startsWith(`${CHECKOUT_RESULT_ACCESS_TOKEN_VERSION}.`) ?? false;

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
    (version !== CHECKOUT_RESULT_ACCESS_TOKEN_VERSION &&
      version !== CHECKOUT_RESULT_ACCESS_TOKEN_LEGACY_VERSION) ||
    !signature ||
    rest.length > 0
  ) {
    return false;
  }

  return constantTimeEquals(signature, computeTokenSignature(input, version));
};
