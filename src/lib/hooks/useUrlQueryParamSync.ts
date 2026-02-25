"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type UseUrlQueryParamSyncParams = {
  key: string;
  value: string;
  defaultValue?: string;
  debounceMs?: number;
  normalize?: (value: string) => string;
};

export function useUrlQueryParamSync({
  key,
  value,
  defaultValue,
  debounceMs = 0,
  normalize,
}: UseUrlQueryParamSyncParams) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const normalizeValue = (raw: string) => (normalize ? normalize(raw) : raw);

    const nextValue = normalizeValue(value);
    const currentValue = normalizeValue(searchParams.get(key) ?? defaultValue ?? "");
    if (currentValue === nextValue) {
      return;
    }

    const update = () => {
      const params = new URLSearchParams(searchParams.toString());
      const shouldDelete = nextValue === "" || (defaultValue !== undefined && nextValue === defaultValue);

      if (shouldDelete) {
        params.delete(key);
      } else {
        params.set(key, nextValue);
      }
      params.delete("page");

      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    };

    if (debounceMs <= 0) {
      update();
      return;
    }

    const timeoutId = setTimeout(update, debounceMs);
    return () => clearTimeout(timeoutId);
  }, [debounceMs, defaultValue, key, normalize, pathname, router, searchParams, value]);
}
