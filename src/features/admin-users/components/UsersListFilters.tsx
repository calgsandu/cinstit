"use client";

import { Search } from "lucide-react";
import type { RoleFilter } from "@/features/admin-users/types";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { useUsersList } from "@/features/admin-users/context/UsersListContext";
import { useUrlQueryParamSync } from "@/lib/hooks/useUrlQueryParamSync";

const roleFilterOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "Tot" },
  { value: "admin", label: "Admin" },
  { value: "user", label: "User" },
];

export function UsersListFilters() {
  const { searchTerm, setSearchTerm, roleFilter, setRoleFilter } =
    useUsersList();

  useUrlQueryParamSync({
    key: "q",
    value: searchTerm,
    debounceMs: 300,
    normalize: (value) => value.trim(),
  });
  useUrlQueryParamSync({
    key: "role",
    value: roleFilter,
    defaultValue: "all",
  });

  return (
    <div className="col-span-12 grid grid-cols-12 gap-3 lg:gap-4 items-center">
      <div className="col-span-12 lg:col-span-5">
        <AdminDropdown
          value={roleFilter}
          onChange={(value) => setRoleFilter(value as RoleFilter)}
          options={roleFilterOptions}
          placeholder="Tot"
          buttonClassName="rounded-full text-sm font-semibold bg-white"
        />
      </div>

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
    </div>
  );
}
