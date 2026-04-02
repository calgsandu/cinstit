"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AdminRouteError
      title="Eroare la incarcarea newsletter-ului"
      subtitle="Nu am putut incarca lista de abonati sau template-ul de baza."
      error={error}
      reset={reset}
    />
  );
}
