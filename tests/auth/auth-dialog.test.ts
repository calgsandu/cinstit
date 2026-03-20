import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_AUTH_REDIRECT,
  sanitizeRedirectTo,
} from "../../src/features/storefront/lib/auth-dialog";

test("sanitizeRedirectTo allows only local relative redirects", () => {
  assert.equal(
    sanitizeRedirectTo("/account?tab=orders#history"),
    "/account?tab=orders#history",
  );
  assert.equal(
    sanitizeRedirectTo("/checkout/rezultat?ok=1"),
    "/checkout/rezultat?ok=1",
  );
});

test("sanitizeRedirectTo rejects malformed or external values", () => {
  assert.equal(sanitizeRedirectTo("https://evil.example"), DEFAULT_AUTH_REDIRECT);
  assert.equal(sanitizeRedirectTo("//evil.example/path"), DEFAULT_AUTH_REDIRECT);
  assert.equal(sanitizeRedirectTo("javascript:alert(1)"), DEFAULT_AUTH_REDIRECT);
  assert.equal(sanitizeRedirectTo(""), DEFAULT_AUTH_REDIRECT);
  assert.equal(sanitizeRedirectTo(undefined, "/fallback"), "/fallback");
});
