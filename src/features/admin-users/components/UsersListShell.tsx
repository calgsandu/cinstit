"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { ListPagination } from "@/components/admin/ListPagination";
import { UsersListHeader } from "@/features/admin-users/components/UsersListHeader";
import { UsersListFilters } from "@/features/admin-users/components/UsersListFilters";
import { UsersListItems } from "@/features/admin-users/components/UsersListItems";
import type { PaginationView } from "@/lib/pagination";

type UsersListShellProps = {
  pagination: PaginationView;
};

export function UsersListShell({ pagination }: UsersListShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <UsersListHeader titleClassName="font-anton" />
        <UsersListFilters />
        <ListPagination pagination={pagination} className="mb-6 mt-0" />
        <UsersListItems titleClassName="font-anton" />
      </AdminPanel>
    </AdminGrid>
  );
}
