"use client";

import { AdminRouteError } from "@/components/admin/AdminRouteError";

export default function ProductsError({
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
      title="Eroare la produse"
      subtitle="Nu am putut afisa datele produselor."
      backHref="/dashboard/produse/vizualizare"
      backLabel="Inapoi la produse"
    />
  );
}
