import assert from "node:assert/strict";
import test from "node:test";
import { createSlidingWindowRateLimiter } from "../../src/lib/security/sliding-window-rate-limit";

test("sliding window limiter blocks flood traffic and recovers after the window", () => {
  const limiter = createSlidingWindowRateLimiter({
    windowMs: 1_000,
    max: 2,
  });

  assert.equal(limiter.consume("91.250.245.70", 0).allowed, true);
  assert.equal(limiter.consume("91.250.245.70", 100).allowed, true);

  const blocked = limiter.consume("91.250.245.70", 200);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  const recovered = limiter.consume("91.250.245.70", 1_200);
  assert.equal(recovered.allowed, true);
});

test("sliding window limiter isolates keys independently", () => {
  const limiter = createSlidingWindowRateLimiter({
    windowMs: 1_000,
    max: 1,
  });

  assert.equal(limiter.consume("ip-a", 0).allowed, true);
  assert.equal(limiter.consume("ip-b", 0).allowed, true);
  assert.equal(limiter.consume("ip-a", 100).allowed, false);
});
