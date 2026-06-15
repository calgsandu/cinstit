"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { adminInputClass } from "@/components/admin/admin-ui";
import type { GameProductOption } from "@/features/admin-game/types";

type Props = {
  excludeIds?: number[];
  onPick: (option: { variantId: number; name: string }) => void;
};

export function GameProductPicker({ excludeIds = [], onPick }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GameProductOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/admin/game/product-search?q=${encodeURIComponent(q)}`,
          { signal: ctrl.signal },
        );
        if (res.ok) {
          const data = (await res.json()) as { items: GameProductOption[] };
          setResults(data.items);
          setOpen(true);
        }
      } catch {
        /* abort / network */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const visible = results.filter((r) => !excludeIds.includes(r.variantId));

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Caută produs după nume sau SKU..."
          className={`${adminInputClass} pl-9`}
          autoComplete="off"
        />
      </div>

      {open && (visible.length > 0 || query.trim().length >= 2) ? (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-black/15 bg-white shadow-lg">
          {visible.length === 0 ? (
            <li className="px-3 py-3 text-sm opacity-60">
              {loading ? "Se caută..." : "Niciun produs găsit."}
            </li>
          ) : (
            visible.map((item) => (
              <li key={item.variantId}>
                <button
                  type="button"
                  onClick={() => {
                    onPick({ variantId: item.variantId, name: item.name });
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-black/5"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{item.name}</span>
                    <span className="block text-xs opacity-60">
                      SKU {item.sku ?? "—"}
                      {item.price ? ` · ${Number(item.price)} MDL` : ""}
                    </span>
                  </span>
                  <Check className="h-4 w-4 shrink-0 opacity-0" />
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
