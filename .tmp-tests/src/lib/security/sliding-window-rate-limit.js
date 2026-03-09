"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSlidingWindowRateLimiter = void 0;
const normalizeWindow = (value) => Number.isFinite(value) && value > 0 ? Math.floor(value) : 60_000;
const normalizeMax = (value) => Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
const trimWindow = (timestamps, windowStart) => timestamps.filter((timestamp) => timestamp > windowStart);
const createSlidingWindowRateLimiter = (config) => {
    const windowMs = normalizeWindow(config.windowMs);
    const max = normalizeMax(config.max);
    const buckets = new Map();
    const consume = (key, now = Date.now()) => {
        const normalizedKey = key.trim() || "anonymous";
        const windowStart = now - windowMs;
        const history = trimWindow(buckets.get(normalizedKey) ?? [], windowStart);
        if (history.length >= max) {
            const retryAfterMs = Math.max(windowMs - (now - history[0]), 0);
            buckets.set(normalizedKey, history);
            return {
                allowed: false,
                retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
                remaining: 0,
            };
        }
        history.push(now);
        buckets.set(normalizedKey, history);
        for (const [bucketKey, timestamps] of buckets.entries()) {
            const trimmed = trimWindow(timestamps, windowStart);
            if (trimmed.length === 0) {
                buckets.delete(bucketKey);
                continue;
            }
            if (trimmed.length !== timestamps.length) {
                buckets.set(bucketKey, trimmed);
            }
        }
        return {
            allowed: true,
            retryAfterSeconds: 0,
            remaining: Math.max(max - history.length, 0),
        };
    };
    const reset = () => {
        buckets.clear();
    };
    return {
        consume,
        reset,
    };
};
exports.createSlidingWindowRateLimiter = createSlidingWindowRateLimiter;
