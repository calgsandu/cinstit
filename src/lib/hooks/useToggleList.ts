"use client";

import { useState } from "react";

export function useToggleList<T>(initialValue: T[] = []) {
  const [items, setItems] = useState<T[]>(initialValue);

  const toggleItem = (item: T) => {
    setItems((prev) =>
      prev.includes(item) ? prev.filter((current) => current !== item) : [...prev, item],
    );
  };

  return { items, setItems, toggleItem };
}
