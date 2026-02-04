"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { OrdersListHeader } from "@/features/orders/components/OrdersListHeader";
import { OrdersListFilters } from "@/features/orders/components/OrdersListFilters";
import { OrdersListItems } from "@/features/orders/components/OrdersListItems";

export function OrdersListShell() {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <OrdersListHeader titleClassName="font-anton" />
        <OrdersListFilters />
        <OrdersListItems titleClassName="font-anton" />
      </AdminPanel>
    </AdminGrid>
  );
}
