"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function AttributesError({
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
      title="Eroare la atribute"
      subtitle="Nu am putut afisa datele atributelor."
      backHref="/dashboard/atribute"
      backLabel="Înapoi la atribute"
    />
  );
}
