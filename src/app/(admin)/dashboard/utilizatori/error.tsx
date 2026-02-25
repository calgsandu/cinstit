"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function UsersError({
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
      title="Eroare la utilizatori"
      subtitle="Nu am putut afisa datele utilizatorilor."
      backHref="/dashboard/utilizatori"
      backLabel="Inapoi la utilizatori"
    />
  );
}
