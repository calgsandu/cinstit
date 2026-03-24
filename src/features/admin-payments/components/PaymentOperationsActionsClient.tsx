"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RefreshCcw } from "lucide-react";
import {
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import {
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
