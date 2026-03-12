"use client";

import { Search } from "lucide-react";
import { useOrdersList } from "@/features/admin-orders/context/OrdersListContext";
import type { DateFilter, StatusFilter } from "@/features/admin-orders/types";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { useUrlQueryParamSync } from "@/lib/hooks/useUrlQueryParamSync";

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

  useUrlQueryParamSync({
    key: "q",
    value: searchTerm,
    debounceMs: 300,
    normalize: (value) => value.trim(),
  });
  useUrlQueryParamSync({
    key: "status",
    value: statusFilter,
    defaultValue: "all",
  });
  useUrlQueryParamSync({
    key: "date",
    value: dateFilter,
    defaultValue: "all",
  });

  return (
    <div className="col-span-12 grid grid-cols-12 gap-3 lg:gap-4 items-center">
      <div className="col-span-12 lg:col-span-5">
        <div className="grid grid-cols-2 gap-3 items-center">
          <div className="w-full">
            <AdminDropdown
              value={dateFilter}
              onChange={(value) => setDateFilter(value as DateFilter)}
              options={dateFilterOptions}
              placeholder="Oricand"
              buttonClassName="rounded-full text-sm font-semibold bg-white"
            />
          </div>

          <div className="w-full">
            <AdminDropdown
              value={statusFilter}
              onChange={(value) => setStatusFilter(value as StatusFilter)}
              options={statusFilterOptions}
              placeholder="Tot"
              buttonClassName="rounded-full text-sm font-semibold bg-white"
            />
          </div>
        </div>
      </div>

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
    </div>
  );
}
