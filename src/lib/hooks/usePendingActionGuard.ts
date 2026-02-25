"use client";

import { useRef, useState } from "react";

export function usePendingActionGuard() {
  const [pendingKeys, setPendingKeys] = useState<Set<string>>(() => new Set());
  const pendingKeysRef = useRef<Set<string>>(new Set());

  const setActionPending = (key: string, value: boolean) => {
    setPendingKeys((prev) => {
      const next = new Set(prev);
      if (value) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const isActionPending = (key: string) =>
    pendingKeysRef.current.has(key) || pendingKeys.has(key);

  const runGuarded = async <T,>(
    key: string,
    task: () => Promise<T>,
  ): Promise<T | null> => {
    if (pendingKeysRef.current.has(key)) {
      return null;
    }

    pendingKeysRef.current.add(key);
    setActionPending(key, true);

    try {
      return await task();
    } finally {
      pendingKeysRef.current.delete(key);
      setActionPending(key, false);
    }
  };

  return { isActionPending, runGuarded };
}
