"use client";

import { ChevronDown, Search } from "lucide-react";
import {
  useOrdersList,
  type DateFilter,
} from "@/context/admin/OrdersListContext";
import type { StatusFilter } from "@/components/admin/orders/types";

const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tot" },
  { value: "in_asteptare", label: "In asteptare" },
  { value: "platita", label: "Platita" },
  { value: "in_livrare", label: "In livrare" },
  { value: "finalizata", label: "Finalizata" },
  { value: "anulata", label: "Anulata" },
  { value: "in_retur", label: "In retur" },
];

const dateFilterOptions: { value: DateFilter; label: string }[] = [
  { value: "all", label: "Oricand" },
  { value: "today", label: "Azi" },
  { value: "week", label: "Saptamana" },
  { value: "month", label: "Luna" },
];

export function OrdersListFilters() {
  const {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
  } = useOrdersList();

  return (
    <div className="col-span-12 grid grid-cols-12 gap-3 lg:gap-4 items-center">
      <div className="col-span-12 lg:col-span-7 relative min-w-0">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
          <Search className="w-5 h-5 stroke-[2.5px]" />
        </div>
        <input
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Cauta dupa ID, user, email, telefon, produs, SKU, oras..."
          className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium shadow-sm"
        />
      </div>

      <div className="col-span-12 lg:col-span-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div className="flex items-center h-full">
            <label className="relative w-full">
              <span className="sr-only">Perioada</span>
              <select
                value={dateFilter}
                onChange={(event) =>
                  setDateFilter(event.target.value as DateFilter)
                }
                className="w-full appearance-none rounded-full border-2 border-cinstit-brown/30 bg-white px-4 py-3 text-sm font-semibold text-cinstit-brown focus:outline-none focus:border-cinstit-brown transition-colors"
              >
                {dateFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cinstit-brown/60" />
            </label>
          </div>

          <div className="flex items-center h-full">
            <label className="relative w-full">
              <span className="sr-only">Status</span>
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className="w-full appearance-none rounded-full border-2 border-cinstit-brown/30 bg-white px-4 py-3 text-sm font-semibold text-cinstit-brown focus:outline-none focus:border-cinstit-brown transition-colors"
              >
                {statusFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cinstit-brown/60" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
