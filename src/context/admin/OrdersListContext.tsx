"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AdminOrder, StatusFilter } from "@/components/admin/orders/types";

export type DateFilter = "all" | "today" | "week" | "month";

type OrdersListContextValue = {
  orders: AdminOrder[];
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  statusFilter: StatusFilter;
  setStatusFilter: (value: StatusFilter) => void;
  dateFilter: DateFilter;
  setDateFilter: (value: DateFilter) => void;
  expandedRows: number[];
  toggleRow: (id: number) => void;
  filteredOrders: AdminOrder[];
  sortedOrders: AdminOrder[];
  stats: {
    total: number;
    pending: number;
    inDelivery: number;
  };
};

const OrdersListContext = createContext<OrdersListContextValue | null>(null);

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const startOfWeekMonday = (date: Date) => {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diff);
  return startOfDay(monday);
};

type OrdersListProviderProps = {
  orders: AdminOrder[];
  initialSearchTerm?: string;
  children: ReactNode;
};

export function OrdersListProvider({
  orders,
  initialSearchTerm = "",
  children,
}: OrdersListProviderProps) {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [expandedRows, setExpandedRows] = useState<number[]>([]);

  const toggleRow = (id: number) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchable = [
        String(order.id),
        order.userId ?? "",
        order.emailVizitator ?? "",
        order.telefon ?? "",
        order.items.map((item) => item.numeProdusSnapshot).join(" "),
        order.items.map((item) => item.skuProdusSnapshot).join(" "),
        order.adresa?.oras ?? "",
        order.adresa?.strada ?? "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchable.includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "all" ? true : order.status === statusFilter;

      const createdAt = new Date(order.createdAt);
      const createdAtTime = Number.isNaN(createdAt.getTime())
        ? null
        : createdAt.getTime();
      const now = new Date();
      const nowTime = now.getTime();

      const matchesDate = (() => {
        if (dateFilter === "all") return true;
        if (createdAtTime == null) return false;
        if (createdAtTime > nowTime) return false;

        if (dateFilter === "today") {
          return createdAtTime >= startOfDay(now);
        }

        if (dateFilter === "week") {
          return createdAtTime >= startOfWeekMonday(now);
        }

        return (
          createdAtTime >=
          new Date(now.getFullYear(), now.getMonth(), 1).getTime()
        );
      })();

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [orders, searchTerm, statusFilter, dateFilter]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [filteredOrders]);

  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter(
      (order) => order.status === "in_asteptare",
    ).length;
    const inDelivery = orders.filter(
      (order) => order.status === "in_livrare",
    ).length;
    return { total, pending, inDelivery };
  }, [orders]);

  const value: OrdersListContextValue = {
    orders,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
    expandedRows,
    toggleRow,
    filteredOrders,
    sortedOrders,
    stats,
  };

  return (
    <OrdersListContext.Provider value={value}>
      {children}
    </OrdersListContext.Provider>
  );
}

export function useOrdersList() {
  const context = useContext(OrdersListContext);
  if (!context) {
    throw new Error("useOrdersList must be used within OrdersListProvider");
  }
  return context;
}
