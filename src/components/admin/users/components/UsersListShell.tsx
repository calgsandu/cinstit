"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { ListPagination } from "@/components/admin/ListPagination";
import { UsersListHeader } from "@/components/admin/users/components/UsersListHeader";
import { UsersListFilters } from "@/components/admin/users/components/UsersListFilters";
import { UsersListItems } from "@/components/admin/users/components/UsersListItems";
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
        <UsersListItems titleClassName="font-anton" />
        <ListPagination pagination={pagination} />
      </AdminPanel>
    </AdminGrid>
  );
}
