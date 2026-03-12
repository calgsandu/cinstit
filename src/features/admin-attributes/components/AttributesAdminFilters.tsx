"use client";

import { Search } from "lucide-react";
import { useAttributesAdmin } from "@/features/admin-attributes/context/AttributesAdminContext";

export function AttributesAdminFilters() {
  const { searchTerm, setSearchTerm, onlyInUse, setOnlyInUse } =
    useAttributesAdmin();

  return (
    <div className="mb-6 border-cinstit-brown/20 rounded-2xl flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-cinstit-brown/50 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Cauta atribut sau valoare..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-cinstit-brown/30 text-cinstit-brown bg-white focus:outline-none focus:border-cinstit-brown"
        />
      </div>
      <label className="inline-flex items-center gap-2 text-cinstit-brown font-medium cursor-pointer select-none">
        <input
          type="checkbox"
          checked={onlyInUse}
          onChange={(event) => setOnlyInUse(event.target.checked)}
          className="w-4 h-4 rounded border-cinstit-brown/40 accent-cinstit-brown"
        />
        Doar atribute in uz
      </label>
    </div>
  );
}
