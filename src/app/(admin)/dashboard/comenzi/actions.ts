"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  getAdminOrderDetailsData,
  updateAdminOrderStatus,
  upsertAdminOrderDelivery,
} from "@/lib/services/admin-orders";
import type { AdminOrder } from "@/components/admin/orders/types";
import { parseOrThrow } from "@/lib/utils/normalizers";

const ordersPath = "/dashboard/comenzi";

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

const updateOrderStatusSchema = z.object({
  orderId: z.coerce.number().int().positive("ID comanda invalid."),
  status: orderStatusSchema,
});

const updateOrderDeliverySchema = z.object({
  orderId: z.coerce.number().int().positive("ID comanda invalid."),
  metoda: z.string().trim().max(100, "Metoda este prea lunga.").optional(),
  curier: z.string().trim().max(100, "Curierul este prea lung.").optional(),
  telefon: z.string().trim().max(20, "Telefon invalid.").optional(),
  trackingCode: z
    .string()
    .trim()
    .max(255, "Codul de tracking este prea lung.")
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

const revalidateOrders = (orderId: number) => {
  revalidatePath(ordersPath);
  revalidatePath(`${ordersPath}/${orderId}`);
};

const getOrderOrThrow = async (orderId: number): Promise<AdminOrder> => {
  const { order } = await getAdminOrderDetailsData(String(orderId));
  if (!order) {
    throw new Error("Comanda nu a fost gasita dupa actualizare.");
  }
  return order;
};

export const updateOrderStatusAction = async (payload: {
  orderId: number;
  status: z.infer<typeof orderStatusSchema>;
}) => {
  const input = parseOrThrow(updateOrderStatusSchema, payload);

  await updateAdminOrderStatus({
    orderId: input.orderId,
    status: input.status,
  });

  revalidateOrders(input.orderId);

  const order = await getOrderOrThrow(input.orderId);
  return { ok: true as const, order };
};

export const updateOrderDeliveryAction = async (payload: {
  orderId: number;
  metoda?: string;
  curier?: string;
  telefon?: string;
  trackingCode?: string;
  cost?: string | number;
  status: z.infer<typeof deliveryStatusSchema>;
}) => {
  const input = parseOrThrow(updateOrderDeliverySchema, payload);

  await upsertAdminOrderDelivery({
    orderId: input.orderId,
    metoda: input.metoda,
    curier: input.curier,
    telefon: input.telefon,
    trackingCode: input.trackingCode,
    cost: input.cost,
    status: input.status,
  });

  revalidateOrders(input.orderId);

  const order = await getOrderOrThrow(input.orderId);
  return { ok: true as const, order };
};
