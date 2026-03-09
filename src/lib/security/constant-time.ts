import { timingSafeEqual } from "node:crypto";

const toBuffer = (value: string) => Buffer.from(value, "utf8");

export const constantTimeEquals = (
  left: string | null | undefined,
  right: string | null | undefined,
) => {
  if (!left || !right) {
    return false;
  }

  const leftBuffer = toBuffer(left);
  const rightBuffer = toBuffer(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
};
