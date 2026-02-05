"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { UsersListHeader } from "@/components/admin/users/components/UsersListHeader";
import { UsersListFilters } from "@/components/admin/users/components/UsersListFilters";
import { UsersListItems } from "@/components/admin/users/components/UsersListItems";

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
