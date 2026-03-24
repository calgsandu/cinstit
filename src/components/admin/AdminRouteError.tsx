"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import {
  adminGhostButtonClass,
  adminPrimaryButtonClass,
} from "@/components/admin/admin-ui";

type AdminRouteErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
};

export function AdminRouteError({
  error,
  reset,
  title = "A aparut o eroare",
  subtitle = "Nu am putut incarca aceasta pagina.",
  backHref = "/dashboard",
  backLabel = "Înapoi la dashboard",
}: AdminRouteErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const errorMessage =
    process.env.NODE_ENV === "development"
      ? error.message
      : "Eroare neasteptata. Incearca din nou.";

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <div className="h-full min-h-[420px] flex items-center justify-center">
          <div className="w-full max-w-xl rounded-[1.8rem] border border-cinstit-brown/10 bg-white/82 p-6 text-cinstit-brown md:p-8">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-red-600" />
              <h1 className={cn("text-2xl uppercase", "font-anton")}>{title}</h1>
            </div>
            <p className="mt-3 text-sm font-medium text-cinstit-brown/80">
              {subtitle}
            </p>
            <p
              role="alert"
              className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorMessage}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={reset}
                className={adminPrimaryButtonClass}
              >
                Reincearca
              </button>
              <Link
                href={backHref}
                className={adminGhostButtonClass}
              >
                {backLabel}
              </Link>
            </div>
          </div>
        </div>
      </AdminPanel>
    </AdminGrid>
  );
}
