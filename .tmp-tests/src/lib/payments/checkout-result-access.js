"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyCheckoutResultAccessToken = exports.createCheckoutResultAccessToken = void 0;
const node_crypto_1 = require("node:crypto");
const constant_time_1 = require("../security/constant-time");
const CHECKOUT_RESULT_ACCESS_TOKEN_VERSION = "v1";
const getCheckoutResultAccessSecret = () => {
    const explicit = process.env.PAYMENT_RESULT_TOKEN_SECRET?.trim() ||
        process.env.AUTH_SESSION_SECRET?.trim();
    if (explicit) {
        return explicit;
    }
    if (process.env.NODE_ENV === "production") {
        throw new Error("Lipsește secretul pentru rezultatul checkout-ului. Setează PAYMENT_RESULT_TOKEN_SECRET sau AUTH_SESSION_SECRET.");
    }
    return process.env.DATABASE_URL?.trim() || "dev-payment-result-secret";
};
const buildTokenPayload = (input) => [
    CHECKOUT_RESULT_ACCESS_TOKEN_VERSION,
    String(input.paymentId),
    input.orderPublicId,
    input.paymentCreatedAt ?? "",
].join(":");
const computeTokenSignature = (input) => (0, node_crypto_1.createHmac)("sha256", getCheckoutResultAccessSecret())
    .update(buildTokenPayload(input))
    .digest("base64url");
const createCheckoutResultAccessToken = (input) => `${CHECKOUT_RESULT_ACCESS_TOKEN_VERSION}.${computeTokenSignature(input)}`;
exports.createCheckoutResultAccessToken = createCheckoutResultAccessToken;
const verifyCheckoutResultAccessToken = (token, input) => {
    const normalized = token?.trim();
    if (!normalized) {
        return false;
    }
    const [version, signature, ...rest] = normalized.split(".");
    if (version !== CHECKOUT_RESULT_ACCESS_TOKEN_VERSION ||
        !signature ||
        rest.length > 0) {
        return false;
    }
    return (0, constant_time_1.constantTimeEquals)(signature, computeTokenSignature(input));
};
exports.verifyCheckoutResultAccessToken = verifyCheckoutResultAccessToken;
