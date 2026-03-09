"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.constantTimeEquals = void 0;
const node_crypto_1 = require("node:crypto");
const toBuffer = (value) => Buffer.from(value, "utf8");
const constantTimeEquals = (left, right) => {
    if (!left || !right) {
        return false;
    }
    const leftBuffer = toBuffer(left);
    const rightBuffer = toBuffer(right);
    if (leftBuffer.length !== rightBuffer.length) {
        return false;
    }
    return (0, node_crypto_1.timingSafeEqual)(leftBuffer, rightBuffer);
};
exports.constantTimeEquals = constantTimeEquals;
