"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { OrdersListHeader } from "@/components/admin/orders/components/OrdersListHeader";
import { OrdersListFilters } from "@/components/admin/orders/components/OrdersListFilters";
import { OrdersListItems } from "@/components/admin/orders/components/OrdersListItems";
import { PaginationControls } from "@/components/admin/PaginationControls";

type OrdersListShellProps = {
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export function OrdersListShell({ pagination }: OrdersListShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <OrdersListHeader titleClassName="font-anton" />
        <OrdersListFilters />
        <OrdersListItems titleClassName="font-anton" />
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
