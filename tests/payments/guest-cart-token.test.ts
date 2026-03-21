import assert from "node:assert/strict";
import test from "node:test";
import {
  createGuestCartUserToken,
  verifyGuestCartUserToken,
} from "../../src/lib/server/guest-cart-token";

const withGuestSecret = (secret: string, run: () => void) => {
  const env = process.env as Record<string, string | undefined>;
  const previousGuest = process.env.GUEST_CART_TOKEN_SECRET;
  const previousNeon = process.env.NEON_AUTH_COOKIE_SECRET;
  const previousAuth = process.env.AUTH_SESSION_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;

  env.GUEST_CART_TOKEN_SECRET = secret;
  env.NEON_AUTH_COOKIE_SECRET = "";
  env.AUTH_SESSION_SECRET = "";
  env.NODE_ENV = "test";

  try {
    run();
  } finally {
    if (previousGuest === undefined) {
      delete env.GUEST_CART_TOKEN_SECRET;
    } else {
      env.GUEST_CART_TOKEN_SECRET = previousGuest;
    }

    if (previousNeon === undefined) {
      delete env.NEON_AUTH_COOKIE_SECRET;
    } else {
      env.NEON_AUTH_COOKIE_SECRET = previousNeon;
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
};

test("guest cart tokens round-trip only for signed guest ids", () => {
  withGuestSecret("guest-cart-secret", () => {
    const guestUserId = "guest_12345678-1234-4123-8123-1234567890ab";
    const token = createGuestCartUserToken(guestUserId);

    assert.equal(verifyGuestCartUserToken(token), guestUserId);
  });
});

test("guest cart tokens reject raw ids and tampered signatures", () => {
  withGuestSecret("guest-cart-secret", () => {
    const guestUserId = "guest_12345678-1234-4123-8123-1234567890ab";
    const token = createGuestCartUserToken(guestUserId);

    assert.equal(verifyGuestCartUserToken(guestUserId), null);
    assert.equal(verifyGuestCartUserToken(`${token}x`), null);
    assert.equal(
      verifyGuestCartUserToken(
        token.replace("12345678-1234-4123-8123-1234567890ab", "12345678-1234-4123-8123-1234567890ac"),
      ),
      null,
    );
  });
});
