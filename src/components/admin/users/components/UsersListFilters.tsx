"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import type { RoleFilter } from "@/components/admin/users/types";
import { useUsersList } from "@/context/admin/UsersListContext";

const roleFilterOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "Tot" },
  { value: "admin", label: "Admin" },
  { value: "user", label: "User" },
];

export function UsersListFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { searchTerm, setSearchTerm, roleFilter, setRoleFilter } =
    useUsersList();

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
    const currentRole = searchParams.get("role") ?? "all";
    if (currentRole === roleFilter) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (roleFilter === "all") {
      params.delete("role");
    } else {
      params.set("role", roleFilter);
    }
    params.delete("page");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [pathname, roleFilter, router, searchParams]);

  const hasActiveFilters = searchTerm.trim().length > 0 || roleFilter !== "all";
  const activeFilters: string[] = [];
  if (searchTerm.trim()) {
    activeFilters.push(`Cautare: "${searchTerm.trim()}"`);
  }
  if (roleFilter !== "all") {
    const label = roleFilterOptions.find(
      (option) => option.value === roleFilter,
    )?.label;
    if (label) activeFilters.push(`Rol: ${label}`);
  }

  const handleResetFilters = () => {
    setSearchTerm("");
    setRoleFilter("all");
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
          placeholder="Cauta dupa ID, email sau nume..."
          className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium shadow-sm"
        />
      </div>

      <div className="col-span-12 lg:col-span-5">
        <label className="relative w-full">
          <span className="sr-only">Rol</span>
          <select
            value={roleFilter}
            onChange={(event) =>
              setRoleFilter(event.target.value as RoleFilter)
            }
            className="w-full appearance-none rounded-full border-2 border-cinstit-brown/30 bg-white px-4 py-3 text-sm font-semibold text-cinstit-brown focus:outline-none focus:border-cinstit-brown transition-colors"
          >
            {roleFilterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cinstit-brown/60" />
        </label>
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
