"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const sliding_window_rate_limit_1 = require("../../src/lib/security/sliding-window-rate-limit");
(0, node_test_1.default)("sliding window limiter blocks flood traffic and recovers after the window", () => {
    const limiter = (0, sliding_window_rate_limit_1.createSlidingWindowRateLimiter)({
        windowMs: 1_000,
        max: 2,
    });
    strict_1.default.equal(limiter.consume("91.250.245.70", 0).allowed, true);
    strict_1.default.equal(limiter.consume("91.250.245.70", 100).allowed, true);
    const blocked = limiter.consume("91.250.245.70", 200);
    strict_1.default.equal(blocked.allowed, false);
    strict_1.default.ok(blocked.retryAfterSeconds >= 1);
    const recovered = limiter.consume("91.250.245.70", 1_200);
    strict_1.default.equal(recovered.allowed, true);
});
(0, node_test_1.default)("sliding window limiter isolates keys independently", () => {
    const limiter = (0, sliding_window_rate_limit_1.createSlidingWindowRateLimiter)({
        windowMs: 1_000,
        max: 1,
    });
    strict_1.default.equal(limiter.consume("ip-a", 0).allowed, true);
    strict_1.default.equal(limiter.consume("ip-b", 0).allowed, true);
    strict_1.default.equal(limiter.consume("ip-a", 100).allowed, false);
});
