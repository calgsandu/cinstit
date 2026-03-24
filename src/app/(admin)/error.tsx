"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function AdminError({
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
      title="Eroare in admin panel"
      subtitle="A aparut o problema la incarcarea zonei de administrare."
      backHref="/dashboard"
      backLabel="Înapoi la dashboard"
    />
  );
}
