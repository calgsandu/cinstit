"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import {
  useOrdersList,
} from "@/context/admin/OrdersListContext";
import type {
  DateFilter,
  StatusFilter,
} from "@/components/admin/orders/types";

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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
  } = useOrdersList();

  useEffect(() => {
    const currentQuery = (searchParams.get("q") ?? "").trim();
    const nextQuery = searchTerm.trim();

    if (currentQuery === nextQuery) {
      return;
    }

    const timeoutId = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (nextQuery) {
        params.set("q", nextQuery);
      } else {
        params.delete("q");
      }
      params.delete("page");

      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [pathname, router, searchParams, searchTerm]);

  useEffect(() => {
    const currentStatus = searchParams.get("status") ?? "all";
    if (currentStatus === statusFilter) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (statusFilter === "all") {
      params.delete("status");
    } else {
      params.set("status", statusFilter);
    }
    params.delete("page");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [pathname, router, searchParams, statusFilter]);

  useEffect(() => {
    const currentDate = searchParams.get("date") ?? "all";
    if (currentDate === dateFilter) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (dateFilter === "all") {
      params.delete("date");
    } else {
      params.set("date", dateFilter);
    }
    params.delete("page");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [dateFilter, pathname, router, searchParams]);

  const hasActiveFilters =
    searchTerm.trim().length > 0 || statusFilter !== "all" || dateFilter !== "all";
  const activeFilters: string[] = [];
  if (searchTerm.trim()) {
    activeFilters.push(`Cautare: "${searchTerm.trim()}"`);
  }
  if (statusFilter !== "all") {
    const label = statusFilterOptions.find(
      (option) => option.value === statusFilter,
    )?.label;
    if (label) activeFilters.push(`Status: ${label}`);
  }
  if (dateFilter !== "all") {
    const label = dateFilterOptions.find(
      (option) => option.value === dateFilter,
    )?.label;
    if (label) activeFilters.push(`Perioada: ${label}`);
  }

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setDateFilter("all");
    router.replace(pathname);
  };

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

      {hasActiveFilters ? (
        <div className="col-span-12 flex flex-wrap items-center gap-2">
          {activeFilters.map((label) => (
            <span
              key={label}
              className="rounded-full border border-cinstit-brown/25 bg-white px-3 py-1 text-xs font-semibold text-cinstit-brown"
            >
              {label}
            </span>
          ))}
          <button
            type="button"
            onClick={handleResetFilters}
            className="rounded-full border border-cinstit-brown/30 px-3 py-1 text-xs font-semibold text-cinstit-brown hover:bg-cinstit-highlight transition-colors"
          >
            Reset filtre
          </button>
        </div>
      ) : null}
    </div>
  );
}
