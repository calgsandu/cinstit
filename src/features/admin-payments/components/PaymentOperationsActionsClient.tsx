"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellRing, LoaderCircle, RefreshCcw } from "lucide-react";
import {
  adminGhostButtonClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import {
  runMaibOpsCheckAction,
  runMaibReconciliationAction,
} from "@/features/admin-payments/actions";

type ActionState =
  | {
      tone: "success" | "error";
      message: string;
    }
  | null;

export function PaymentOperationsActionsClient() {
  const router = useRouter();
  const [actionState, setActionState] = useState<ActionState>(null);
  const [isPending, startTransition] = useTransition();

  const runReconcile = () => {
    startTransition(async () => {
      try {
        const result = await runMaibReconciliationAction();
        setActionState({
          tone: "success",
          message:
            result.count > 0
              ? `Reconcilierea a procesat ${result.count} plăți pending.`
              : "Reconcilierea s-a executat și nu a găsit plăți pending de procesat.",
        });
        router.refresh();
      } catch (error) {
        setActionState({
          tone: "error",
          message:
            error instanceof Error
              ? error.message
              : "Reconcilierea nu a putut fi executată.",
        });
      }
    });
  };

  const runOpsCheck = (notify: boolean) => {
    startTransition(async () => {
      try {
        const result = await runMaibOpsCheckAction(notify);
        const baseMessage =
          result.alertsCount > 0
            ? `Ops check a detectat ${result.alertsCount} alert${result.alertsCount === 1 ? "ă" : "e"}.`
            : "Ops check a rulat fără alerte active.";

        setActionState({
          tone: "success",
          message:
            notify && result.alertsCount > 0
              ? result.delivered
                ? `${baseMessage} Notificarea webhook a fost trimisă.`
                : `${baseMessage} Notificarea webhook nu a fost trimisă.`
              : baseMessage,
        });
        router.refresh();
      } catch (error) {
        setActionState({
          tone: "error",
          message:
            error instanceof Error ? error.message : "Ops check a eșuat.",
        });
      }
    });
  };

  return (
    <div className="flex flex-col items-stretch gap-3 sm:items-end">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={runReconcile}
          disabled={isPending}
          className={adminSecondaryButtonClass}
        >
          {isPending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCcw className="h-4 w-4" />
          )}
          <span>Rulează reconcilierea</span>
        </button>

        <button
          type="button"
          onClick={() => runOpsCheck(false)}
          disabled={isPending}
          className={adminPrimaryButtonClass}
        >
          {isPending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <BellRing className="h-4 w-4" />
          )}
          <span>Verifică alertele</span>
        </button>

        <button
          type="button"
          onClick={() => runOpsCheck(true)}
          disabled={isPending}
          className={adminGhostButtonClass}
        >
          {isPending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <BellRing className="h-4 w-4" />
          )}
          <span>Verifică și notifică</span>
        </button>
      </div>

      {actionState ? (
        <p
          className={
            actionState.tone === "success"
              ? "max-w-[52ch] rounded-[1.15rem] border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900"
              : "max-w-[52ch] rounded-[1.15rem] border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-800"
          }
        >
          {actionState.message}
        </p>
      ) : null}
    </div>
  );
}
