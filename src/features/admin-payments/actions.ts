"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import {
  evaluateMaibOperationalAlerts,
  getMaibOperationalAlertThresholds,
  sendMaibOperationalAlerts,
} from "@/lib/payments/maib-operations";
import { getAdminPaymentOperationsData } from "@/features/admin-payments/server/admin-payment-operations";
import { runPendingPaymentsReconciliation } from "@/features/store/server/checkout";
import { requireAuthenticatedAdminUser } from "@/lib/server/admin-auth";

const paymentsOpsPath = "/dashboard/plati";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-payments-ops",
  maxPayloadBytes: 64 * 1024,
  perClientMax: 10,
  globalMax: 40,
});

const revalidatePaymentOps = () => {
  revalidatePath(paymentsOpsPath);
  revalidatePath("/dashboard");
  revalidateTag("admin-dashboard", "max");
};

export const runMaibReconciliationAction = async () => {
  await requireAuthenticatedAdminUser();

  return mutationGuard.runIdempotent(
    {
      action: "runMaibReconciliationAction",
      payload: { scope: "manual" },
      rateLimitKey: "reconcile",
    },
    async () => {
      const results = await runPendingPaymentsReconciliation(25);
      revalidatePaymentOps();

      return {
        ok: true as const,
        count: results.length,
      };
    },
  );
};

export const runMaibOpsCheckAction = async (notify = false) => {
  await requireAuthenticatedAdminUser();

  return mutationGuard.runIdempotent(
    {
      action: "runMaibOpsCheckAction",
      payload: { notify },
      rateLimitKey: notify ? "ops-check-notify" : "ops-check",
    },
    async () => {
      const data = await getAdminPaymentOperationsData();
      const thresholds = getMaibOperationalAlertThresholds();
      const alerts = evaluateMaibOperationalAlerts(data.summary, thresholds);

      let delivered = false;
      if (notify && alerts.length > 0) {
        const result = await sendMaibOperationalAlerts({
          summary: data.summary,
          alerts,
          source: "manual",
        });
        delivered = result.delivered;
      }

      revalidatePaymentOps();

      return {
        ok: true as const,
        alertsCount: alerts.length,
        delivered,
      };
    },
  );
};
