"use client";

import { Search } from "lucide-react";
import { useCategories } from "@/features/admin-categories/context/CategoriesContext";

export function CategoriesSearch() {
  const { searchTerm, setSearchTerm } = useCategories();

  return (
    <div className="relative mb-6">
      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
        <Search className="w-6 h-6 stroke-[2.5px]" />
      </div>
      <input
        type="text"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        placeholder="Cauta categorii sau subcategorii..."
        className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium"
      />
    </div>
  );
}
