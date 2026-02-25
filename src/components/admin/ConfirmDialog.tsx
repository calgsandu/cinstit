"use client";

import { cn } from "@/lib/utils";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  pending?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirma",
  cancelLabel = "Anuleaza",
  tone = "default",
  pending = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <AccessibleDialog title={title} onClose={onClose}>
      <div className="space-y-5 p-6">
        <p className="text-sm text-cinstit-brown/80">{description}</p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="rounded-full border border-cinstit-brown/30 px-5 py-2 text-sm font-semibold text-cinstit-brown transition-colors hover:bg-cinstit-highlight disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={pending}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              tone === "danger"
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
            )}
          >
            {pending ? "Se proceseaza..." : confirmLabel}
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}

