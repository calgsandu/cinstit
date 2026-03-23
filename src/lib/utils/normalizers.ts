import { z } from "zod";
import type { OrderStatus, PaymentStatus } from "@/lib/types/orders";

export const toIso = (value?: string | Date | null) => {
  if (!value) return new Date().toISOString();

  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
};

export const normalizeOrderStatus = (value?: string | null): OrderStatus => {
  if (
    value === "in_asteptare" ||
    value === "platita" ||
    value === "in_livrare" ||
    value === "finalizata" ||
    value === "anulata" ||
    value === "in_retur"
  ) {
    return value;
  }
  return "in_asteptare";
};

export const normalizePaymentStatus = (
  value?: string | null,
): PaymentStatus | null => {
  if (
    value === "initiata" ||
    value === "in_asteptare" ||
    value === "procesare" ||
    value === "autorizata" ||
    value === "reusita" ||
    value === "anulata" ||
    value === "esuat" ||
    value === "expirata" ||
    value === "rambursata" ||
    value === "partial_rambursata" ||
    value === "suspecta"
  ) {
    return value;
  }
  return null;
};

export const parseOrThrow = <T>(
  schema: z.ZodType<T>,
  input: unknown,
): T => {
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    return parsed.data;
  }

  const firstIssue = parsed.error.issues[0];
  throw new Error(firstIssue?.message ?? "Date invalide.");
};

/**
 * Safely serializes data for use in <script type="application/ld+json">.
 * Escapes <, >, and & to prevent XSS via dangerouslySetInnerHTML if product
 * data contains "</script>" or similar HTML injection strings.
 */
export const safeJsonLd = (data: unknown): string =>
  JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
