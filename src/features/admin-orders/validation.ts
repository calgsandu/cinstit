import { z } from "zod";

export const ORDER_DELIVERY_TEXT_MAX_LENGTH = 100;
export const ORDER_PHONE_MAX_LENGTH = 20;
export const ORDER_TRACKING_MAX_LENGTH = 255;

const orderStatusSchema = z.enum([
  "in_asteptare",
  "platita",
  "in_livrare",
  "finalizata",
  "anulata",
  "in_retur",
]);

const deliveryStatusSchema = z.enum([
  "pregatire",
  "expediata",
  "livrata",
  "retur",
]);

export const updateOrderStatusSchema = z.object({
  orderId: z.coerce.number().int().positive("ID comanda invalid."),
  status: orderStatusSchema,
});

export const updateOrderDeliverySchema = z.object({
  orderId: z.coerce.number().int().positive("ID comanda invalid."),
  metoda: z
    .string()
    .trim()
    .max(ORDER_DELIVERY_TEXT_MAX_LENGTH, "Metoda este prea lunga.")
    .optional(),
  curier: z
    .string()
    .trim()
    .max(ORDER_DELIVERY_TEXT_MAX_LENGTH, "Curierul este prea lung.")
    .optional(),
  telefon: z.string().trim().max(ORDER_PHONE_MAX_LENGTH, "Telefon invalid.").optional(),
  trackingCode: z
    .string()
    .trim()
    .max(ORDER_TRACKING_MAX_LENGTH, "Codul de tracking este prea lung.")
    .optional(),
  cost: z
    .union([z.string(), z.number()])
    .optional()
    .transform((value) => {
      if (value === undefined || value === null) return undefined;
      const normalized = String(value).trim();
      if (!normalized) return undefined;
      return Number(normalized.replace(",", "."));
    })
    .pipe(
      z
        .number()
        .min(0, "Costul nu poate fi negativ.")
        .max(9999999999.99, "Costul depaseste limita permisa.")
        .optional(),
    ),
  status: deliveryStatusSchema,
});

export const refundOrderPaymentSchema = z.object({
  orderId: z.coerce.number().int().positive("ID comanda invalid."),
  amount: z
    .union([z.string(), z.number()])
    .optional()
    .transform((value) => {
      if (value === undefined || value === null) return undefined;
      const normalized = String(value).trim();
      if (!normalized) return undefined;
      return Number(normalized.replace(",", "."));
    })
    .pipe(
      z
        .number()
        .min(0.01, "Suma refund-ului trebuie sa fie mai mare decat zero.")
        .max(9999999999.99, "Suma refund-ului depaseste limita permisa.")
        .optional(),
    ),
});

export const orderStatusFieldLabelMap: Record<string, string> = {
  orderId: "Comanda",
  status: "Comanda > Status",
};

export const orderDeliveryFieldLabelMap: Record<string, string> = {
  orderId: "Comanda",
  metoda: "Livrare > Metoda",
  curier: "Livrare > Curier",
  telefon: "Livrare > Telefon",
  trackingCode: "Livrare > Tracking",
  cost: "Livrare > Cost",
  status: "Livrare > Status",
};

export const refundFieldLabelMap: Record<string, string> = {
  orderId: "Comanda",
  amount: "Refund > Suma",
};

export { deliveryStatusSchema, orderStatusSchema };
