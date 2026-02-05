"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { OrdersListHeader } from "@/components/admin/orders/components/OrdersListHeader";
import { OrdersListFilters } from "@/components/admin/orders/components/OrdersListFilters";
import { OrdersListItems } from "@/components/admin/orders/components/OrdersListItems";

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
