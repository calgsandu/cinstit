"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AdminUser, RoleFilter } from "@/components/admin/users/types";
import type { AdminOrder, OrderStatus } from "@/components/admin/orders/types";
import { formatMoney } from "@/components/admin/orders/utils";

type UsersListContextValue = {
  users: AdminUser[];
  orders: AdminOrder[];
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  roleFilter: RoleFilter;
  setRoleFilter: (value: RoleFilter) => void;
  expandedRows: string[];
  toggleRow: (id: string) => void;
  filteredUsers: AdminUser[];
  ordersByUserId: Map<
    string,
    {
      id: number;
      number: string;
      total: string;
      date: string;
      status: OrderStatus;
    }[]
  >;
  stats: {
    total: number;
    admins: number;
    banned: number;
  };
};

const UsersListContext = createContext<UsersListContextValue | null>(null);

type UsersListProviderProps = {
  users: AdminUser[];
  orders: AdminOrder[];
  children: ReactNode;
};

export function UsersListProvider({
  users,
  orders,
  children,
}: UsersListProviderProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [expandedRows, setExpandedRows] = useState<string[]>([]);

  const toggleRow = (id: string) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = [user.email, user.name, user.id]
        .filter(Boolean)
        .some((value) =>
          value?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      const matchesRole =
        roleFilter === "all" ? true : user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((user) => user.role === "admin").length;
    const banned = users.filter((user) => user.banned).length;
    return { total, admins, banned };
  }, [users]);

  const ordersByUserId = useMemo(() => {
    const map = new Map<
      string,
      {
        id: number;
        number: string;
        total: string;
        date: string;
        status: OrderStatus;
      }[]
    >();
    for (const order of orders) {
      if (!order.userId) continue;
      const list = map.get(order.userId) ?? [];
      list.push({
        id: order.id,
        number: `EC-${order.id}`,
        total: formatMoney(order.total),
        date: order.createdAt,
        status: order.status,
      });
      map.set(order.userId, list);
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
    }
    return map;
  }, [orders]);

  const value: UsersListContextValue = {
    users,
    orders,
    searchTerm,
    setSearchTerm,
    roleFilter,
    setRoleFilter,
    expandedRows,
    toggleRow,
    filteredUsers,
    ordersByUserId,
    stats,
  };

  return (
    <UsersListContext.Provider value={value}>
      {children}
    </UsersListContext.Provider>
  );
}

export function useUsersList() {
  const context = useContext(UsersListContext);
  if (!context) {
    throw new Error("useUsersList must be used within UsersListProvider");
  }
  return context;
}
