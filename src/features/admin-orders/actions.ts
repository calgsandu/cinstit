"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import {
  getAdminOrderDetailsData,
  refundAdminOrderPayment,
  updateAdminOrderStatus,
  upsertAdminOrderDelivery,
} from "@/features/admin-orders/server/admin-orders";
import type { AdminOrder } from "@/features/orders";
import { parseOrThrow } from "@/lib/utils/normalizers";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { recordAdminAuditLog } from "@/lib/server/admin-audit";

const ordersPath = "/dashboard/comenzi";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-orders",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 256 * 1024,
  perClientMax: 25,
  globalMax: 120,
});
const logAction = mutationGuard.log;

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
const refundOrderPaymentSchema = z.object({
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

const revalidateOrders = (orderId: number) => {
  revalidatePath(ordersPath);
  revalidatePath(`${ordersPath}/${orderId}`);
  revalidateTag("admin-dashboard", "max");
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
  return mutationGuard.runIdempotent(
    {
      action: "updateOrderStatusAction",
      payload: input,
      rateLimitKey: String(input.orderId),
    },
    async () => {
      try {
        const adminUser = await assertAuthenticatedAdminUser();
        const beforeOrder = await getOrderOrThrow(input.orderId);
        await updateAdminOrderStatus({
          orderId: input.orderId,
          status: input.status,
        });

        revalidateOrders(input.orderId);

        const order = await getOrderOrThrow(input.orderId);
        await recordAdminAuditLog({
          actorUserId: adminUser.id,
          action: "order_status_updated",
          targetType: "order",
          targetId: input.orderId,
          before: {
            status: beforeOrder.status,
          },
          after: {
            status: order.status,
          },
        });
        logAction("updateOrderStatus", "success", {
          orderId: input.orderId,
          status: input.status,
        });
        return { ok: true as const, order };
      } catch (error) {
        logAction("updateOrderStatus", "error", {
          orderId: input.orderId,
          status: input.status,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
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
  return mutationGuard.runIdempotent(
    {
      action: "updateOrderDeliveryAction",
      payload: input,
      rateLimitKey: String(input.orderId),
    },
    async () => {
      try {
        const adminUser = await assertAuthenticatedAdminUser();
        const beforeOrder = await getOrderOrThrow(input.orderId);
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
        await recordAdminAuditLog({
          actorUserId: adminUser.id,
          action: "order_delivery_updated",
          targetType: "order",
          targetId: input.orderId,
          before: beforeOrder.livrare
            ? {
                metoda: beforeOrder.livrare.metoda ?? null,
                curier: beforeOrder.livrare.curier ?? null,
                telefon: beforeOrder.livrare.telefon ?? null,
                trackingCode: beforeOrder.livrare.trackingCode ?? null,
                cost: beforeOrder.livrare.cost ?? null,
                status: beforeOrder.livrare.status ?? null,
              }
            : null,
          after: order.livrare
            ? {
                metoda: order.livrare.metoda ?? null,
                curier: order.livrare.curier ?? null,
                telefon: order.livrare.telefon ?? null,
                trackingCode: order.livrare.trackingCode ?? null,
                cost: order.livrare.cost ?? null,
                status: order.livrare.status ?? null,
              }
            : null,
        });
        logAction("updateOrderDelivery", "success", {
          orderId: input.orderId,
          status: input.status,
        });
        return { ok: true as const, order };
      } catch (error) {
        logAction("updateOrderDelivery", "error", {
          orderId: input.orderId,
          status: input.status,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};

export const refundOrderPaymentAction = async (payload: {
  orderId: number;
  amount?: string | number;
}) => {
  const input = parseOrThrow(refundOrderPaymentSchema, payload);
  return mutationGuard.runIdempotent(
    {
      action: "refundOrderPaymentAction",
      payload: input,
      rateLimitKey: `refund:${input.orderId}`,
    },
    async () => {
      try {
        const adminUser = await assertAuthenticatedAdminUser();
        const beforeOrder = await getOrderOrThrow(input.orderId);
        const result = await refundAdminOrderPayment({
          orderId: input.orderId,
          amount: input.amount,
        });

        revalidateOrders(input.orderId);

        const order = await getOrderOrThrow(input.orderId);
        await recordAdminAuditLog({
          actorUserId: adminUser.id,
          action: "order_payment_refunded",
          targetType: "order",
          targetId: input.orderId,
          before: {
            paymentStatuses: beforeOrder.plati.map((payment) => ({
              id: payment.id,
              status: payment.status ?? null,
              refundAmount: payment.refundAmount ?? null,
            })),
          },
          after: {
            paymentId: result.paymentId,
            refundedAmount: result.refundedAmount,
            paymentStatuses: order.plati.map((payment) => ({
              id: payment.id,
              status: payment.status ?? null,
              refundAmount: payment.refundAmount ?? null,
            })),
          },
        });
        logAction("refundOrderPayment", "success", {
          orderId: input.orderId,
          paymentId: result.paymentId,
          refundedAmount: result.refundedAmount,
        });

        return {
          ok: true as const,
          order,
          message: `Refund-ul de ${result.refundedAmount.toFixed(2)} MDL a fost initiat cu succes.`,
        };
      } catch (error) {
        logAction("refundOrderPayment", "error", {
          orderId: input.orderId,
          message: error instanceof Error ? error.message : "unknown_error",
        });
        throw error;
      }
    },
  );
};
