import { createHmac } from "crypto";
import { constantTimeEquals } from "../security/constant-time";

const GUEST_CART_TOKEN_VERSION = "v1";
const GUEST_USER_ID_PATTERN = /^guest_[0-9a-f-]{36}$/i;

const getGuestCartTokenSecret = () => {
  const explicit =
    process.env.GUEST_CART_TOKEN_SECRET?.trim() ||
    process.env.NEON_AUTH_COOKIE_SECRET?.trim() ||
    process.env.AUTH_SESSION_SECRET?.trim();

  if (explicit) {
    return explicit;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Lipseste secretul pentru cookie-ul guest commerce. Seteaza GUEST_CART_TOKEN_SECRET sau foloseste un secret de sesiune valid.",
    );
  }

  return process.env.DATABASE_URL?.trim() || "dev-guest-cart-token-secret";
};

const signGuestUserId = (guestUserId: string) =>
  createHmac("sha256", getGuestCartTokenSecret())
    .update(`${GUEST_CART_TOKEN_VERSION}:${guestUserId}`)
    .digest("base64url");

export const createGuestCartUserToken = (guestUserId: string) => {
  if (!GUEST_USER_ID_PATTERN.test(guestUserId)) {
    throw new Error("Guest user id invalid.");
  }

  return `${GUEST_CART_TOKEN_VERSION}.${guestUserId}.${signGuestUserId(guestUserId)}`;
};

export const verifyGuestCartUserToken = (rawValue: string | undefined | null) => {
  const normalized = rawValue?.trim();
  if (!normalized) {
    return null;
  }

  const [version, guestUserId, signature, ...rest] = normalized.split(".");
  if (
    version !== GUEST_CART_TOKEN_VERSION ||
    !guestUserId ||
    !signature ||
    rest.length > 0 ||
    !GUEST_USER_ID_PATTERN.test(guestUserId)
  ) {
    return null;
  }

  return constantTimeEquals(signature, signGuestUserId(guestUserId))
    ? guestUserId
    : null;
};
