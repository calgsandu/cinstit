"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { UsersListHeader } from "@/features/users/components/UsersListHeader";
import { UsersListFilters } from "@/features/users/components/UsersListFilters";
import { UsersListItems } from "@/features/users/components/UsersListItems";

export function UsersListShell() {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <UsersListHeader titleClassName="font-anton" />
        <UsersListFilters />
        <UsersListItems titleClassName="font-anton" />
      </AdminPanel>
    </AdminGrid>
  );
}
