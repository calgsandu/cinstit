"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type CheckoutResultStatusClientProps = {
  autoRefresh?: boolean;
  refreshLabel?: string;
  className?: string;
};

export default function CheckoutResultStatusClient({
  autoRefresh = false,
  refreshLabel,
  className,
}: CheckoutResultStatusClientProps) {
  const router = useRouter();

  useEffect(() => {
    if (!autoRefresh) {
      return;
    }

    const timer = window.setTimeout(() => {
      router.refresh();
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [autoRefresh, router]);

  if (!refreshLabel) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className={className}
    >
      {refreshLabel}
    </button>
  );
}
