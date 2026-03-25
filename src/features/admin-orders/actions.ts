"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  getAdminOrderDetailsData,
  refundAdminOrderPayment,
  updateAdminOrderStatus,
  upsertAdminOrderDelivery,
} from "@/features/admin-orders/server/admin-orders";
import type { AdminOrder, DeliveryStatus, OrderStatus } from "@/features/orders";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { recordAdminAuditLog } from "@/lib/server/admin-audit";
import {
  orderDeliveryFieldLabelMap,
  orderStatusFieldLabelMap,
  refundFieldLabelMap,
  refundOrderPaymentSchema,
  updateOrderDeliverySchema,
  updateOrderStatusSchema,
} from "@/features/admin-orders/validation";
import { validateAdminInput } from "@/lib/admin/validation";

const ordersPath = "/dashboard/comenzi";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-orders",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 256 * 1024,
  perClientMax: 25,
  globalMax: 120,
});
const logAction = mutationGuard.log;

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
  status: OrderStatus;
}) => {
  const input = validateAdminInput(updateOrderStatusSchema, payload, {
    summary: "Verifica statusul comenzii:",
    fieldMap: orderStatusFieldLabelMap,
  });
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
  status: DeliveryStatus;
}) => {
  const input = validateAdminInput(updateOrderDeliverySchema, payload, {
    summary: "Verifica datele de livrare:",
    fieldMap: orderDeliveryFieldLabelMap,
  });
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
  const input = validateAdminInput(refundOrderPaymentSchema, payload, {
    summary: "Verifica datele refund-ului:",
    fieldMap: refundFieldLabelMap,
  });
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
