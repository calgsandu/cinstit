"use client";

import { ChevronDown, Search } from "lucide-react";
import type { RoleFilter } from "@/components/admin/users/types";
import { useUsersList } from "@/context/admin/UsersListContext";

const roleFilterOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "Tot" },
  { value: "admin", label: "Admin" },
  { value: "user", label: "User" },
];

export function UsersListFilters() {
  const { searchTerm, setSearchTerm, roleFilter, setRoleFilter } =
    useUsersList();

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
    </div>
  );
}
