"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function OrdersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AdminRouteError
      error={error}
      reset={reset}
      title="Eroare la comenzi"
      subtitle="Nu am putut afisa datele comenzilor."
      backHref="/dashboard/comenzi"
      backLabel="Inapoi la comenzi"
    />
  );
}
