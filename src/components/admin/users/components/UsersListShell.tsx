"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { UsersListHeader } from "@/components/admin/users/components/UsersListHeader";
import { UsersListFilters } from "@/components/admin/users/components/UsersListFilters";
import { UsersListItems } from "@/components/admin/users/components/UsersListItems";
import { PaginationControls } from "@/components/admin/PaginationControls";

type UsersListShellProps = {
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export function UsersListShell({ pagination }: UsersListShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <UsersListHeader titleClassName="font-anton" />
        <UsersListFilters />
        <UsersListItems titleClassName="font-anton" />
        <PaginationControls
          className="mt-6"
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
        />
      </AdminPanel>
    </AdminGrid>
  );
}
