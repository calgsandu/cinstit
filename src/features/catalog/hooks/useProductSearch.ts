"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SearchSuggestion } from "@/features/catalog/server/search";

const DEFAULT_DEBOUNCE_MS = 1000;
const DEFAULT_QUERY_LIMIT = 48;

export type SearchGroup = {
  key: string;
  label: string;
  count: number;
};

type UseProductSearchOptions = {
  isOpen: boolean;
  debounceMs?: number;
  queryLimit?: number;
  query?: string;
  onQueryChange?: (value: string) => void;
};

export const formatSearchPrice = (value: number) =>
  new Intl.NumberFormat("ro-RO", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);

export function useProductSearch({
  isOpen,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  queryLimit = DEFAULT_QUERY_LIMIT,
  query: controlledQuery,
  onQueryChange,
}: UseProductSearchOptions) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cacheRef = useRef(new Map<string, SearchSuggestion[]>());
  const abortRef = useRef<AbortController | null>(null);

  const [internalQuery, setInternalQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<SearchSuggestion[]>([]);
  const [activeGroup, setActiveGroup] = useState<string>("all");

  const query = controlledQuery ?? internalQuery;
  const setQuery = onQueryChange ?? setInternalQuery;
  const trimmedQuery = query.trim();
  const normalizedKey = trimmedQuery.toLowerCase();
  const shouldSearch = isOpen && trimmedQuery.length >= 2;

  useEffect(() => {
    if (!shouldSearch) {
      abortRef.current?.abort();
      setLoading(false);
      setItems([]);
      setActiveGroup("all");
      return;
    }

    const cached = cacheRef.current.get(normalizedKey);
    if (cached) {
      setItems(cached);
      setLoading(false);
      setActiveGroup("all");
      return;
    }

    setLoading(true);
    const timeoutId = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch(
          `/api/search/suggestions?q=${encodeURIComponent(trimmedQuery)}&limit=${queryLimit}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error("Search request failed.");
        }

        const payload = (await response.json()) as { items?: SearchSuggestion[] };
        const nextItems = payload.items ?? [];
        cacheRef.current.set(normalizedKey, nextItems);
        setItems(nextItems);
        setActiveGroup("all");
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setItems([]);
        }
      } finally {
        setLoading(false);
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [debounceMs, normalizedKey, queryLimit, shouldSearch, trimmedQuery]);

  const groups = useMemo<SearchGroup[]>(() => {
    const map = new Map<string, SearchGroup>();
    for (const item of items) {
      const key = item.subcategory || item.category;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          label: item.subcategory || item.category,
          count: 1,
        });
      }
    }

    return [
      { key: "all", label: "Toate produsele", count: items.length },
      ...Array.from(map.values()).sort((left, right) => right.count - left.count),
    ];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (activeGroup === "all") return items;
    return items.filter(
      (item) => item.subcategory === activeGroup || item.category === activeGroup,
    );
  }, [activeGroup, items]);

  const clearSearch = () => {
    setQuery("");
    setItems([]);
    setActiveGroup("all");
    inputRef.current?.focus();
  };

  return {
    inputRef,
    query,
    setQuery,
    trimmedQuery,
    loading,
    items,
    groups,
    activeGroup,
    setActiveGroup,
    filteredItems,
    clearSearch,
  };
}
