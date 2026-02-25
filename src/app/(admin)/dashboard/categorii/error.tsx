"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function CategoriesError({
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
      title="Eroare la categorii"
      subtitle="Nu am putut afisa datele categoriilor."
      backHref="/dashboard/categorii"
      backLabel="Inapoi la categorii"
    />
  );
}
