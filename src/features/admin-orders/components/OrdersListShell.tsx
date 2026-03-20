"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { ListPagination } from "@/components/admin/ListPagination";
import { OrdersListHeader } from "@/features/admin-orders/components/OrdersListHeader";
import { OrdersListFilters } from "@/features/admin-orders/components/OrdersListFilters";
import { OrdersListItems } from "@/features/admin-orders/components/OrdersListItems";
import type { PaginationView } from "@/lib/pagination";

type OrdersListShellProps = {
  pagination: PaginationView;
};

export function OrdersListShell({ pagination }: OrdersListShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <OrdersListHeader titleClassName="font-anton" />
        <OrdersListFilters />
        <ListPagination pagination={pagination} className="mb-6 mt-0" />
        <OrdersListItems titleClassName="font-anton" />
      </AdminPanel>
    </AdminGrid>
  );
}
