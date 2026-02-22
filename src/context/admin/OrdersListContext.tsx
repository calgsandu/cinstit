"use client";

import {
  createContext,
  useEffect,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  AdminOrder,
  DateFilter,
  StatusFilter,
} from "@/components/admin/orders/types";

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

type OrdersListProviderProps = {
  orders: AdminOrder[];
  initialSearchTerm?: string;
  initialStatusFilter?: StatusFilter;
  initialDateFilter?: DateFilter;
  totalItems?: number;
  children: ReactNode;
};

export function OrdersListProvider({
  orders,
  initialSearchTerm = "",
  initialStatusFilter = "all",
  initialDateFilter = "all",
  totalItems,
  children,
}: OrdersListProviderProps) {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>(initialStatusFilter);
  const [dateFilter, setDateFilter] = useState<DateFilter>(initialDateFilter);
  const [expandedRows, setExpandedRows] = useState<number[]>([]);

  useEffect(() => {
    setSearchTerm(initialSearchTerm);
  }, [initialSearchTerm]);
  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);
  useEffect(() => {
    setDateFilter(initialDateFilter);
  }, [initialDateFilter]);

  const toggleRow = (id: number) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const filteredOrders = useMemo(() => orders, [orders]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [filteredOrders]);

  const stats = useMemo(() => {
    const total = totalItems ?? orders.length;
    const pending = orders.filter(
      (order) => order.status === "in_asteptare",
    ).length;
    const inDelivery = orders.filter(
      (order) => order.status === "in_livrare",
    ).length;
    return { total, pending, inDelivery };
  }, [orders, totalItems]);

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
