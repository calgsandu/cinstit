"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import {
  Search,
  Users,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronUp,
  User,
  ShoppingBag,
  MapPin,
  Star,
  ShoppingCart,
} from "lucide-react";
import type { RoleFilter } from "@/features/users/types";
import { roleLabels, statusLabels } from "@/features/users/constants";
import { formatDate } from "@/features/users/utils";
import { mockUsers } from "@/features/users/mocks";
import { mockOrders } from "@/features/orders/mocks";
import { orderStatusMap } from "@/features/orders/constants";
import { formatMoney } from "@/features/orders/utils";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

type StatChipProps = { label: string; value: string; accent?: string };

const StatChip = ({ label, value, accent }: StatChipProps) => (
  <div className="w-full">
    <div className="h-full rounded-[22px] border-2 border-cinstit-brown/30 bg-white/90 px-4 py-3 text-center flex flex-col justify-center">
      <p
        className={cn(
          "text-[0.6rem] uppercase tracking-[0.32em] text-cinstit-brown/60",
          anton.className,
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          "text-2xl leading-tight",
          accent ?? "text-cinstit-brown",
          anton.className,
        )}
      >
        {value}
      </p>
    </div>
  </div>
);

const roleFilterOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "Tot" },
  { value: "admin", label: "Admin" },
  { value: "user", label: "User" },
];

export default function AdminUsersPage() {
  const router = useRouter();
  const { isCollapsed } = useSidemenu();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [expandedRows, setExpandedRows] = useState<string[]>([]);

  const ordersByUserId = useMemo(() => {
    const map = new Map<
      string,
      { id: number; number: string; total: string; date: string; status: string }[]
    >();
    for (const order of mockOrders) {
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
  }, []);

  const toggleRow = (id: string) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const filteredUsers = useMemo(() => {
    return mockUsers.filter((user) => {
      const matchesSearch = [user.email, user.name]
        .filter(Boolean)
        .some((value) =>
          value?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      const matchesRole =
        roleFilter === "all"
          ? true
          : roleFilter === "admin"
            ? user.role === "admin"
            : user.role !== "admin";
      return matchesSearch && matchesRole;
    });
  }, [searchTerm, roleFilter]);

  const sortedUsers = useMemo(() => {
    return [...filteredUsers].sort((a, b) => {
      if (a.status === b.status) return 0;
      return a.status === "active" ? -1 : 1;
    });
  }, [filteredUsers]);

  const stats = useMemo(() => {
    const total = mockUsers.length;
    const admins = mockUsers.filter((user) => user.role === "admin").length;
    const users = total - admins;
    return { total, admins, users };
  }, []);

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
      )}
    >
      <div
        className={cn(
          "transition-all duration-300 row-span-2",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4",
        )}
      >
        <Sidemenu />
      </div>

      <section
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm relative overflow-hidden",
          isCollapsed ? "col-span-10" : "col-span-12",
          "md:row-start-1 md:row-end-6",
          isCollapsed
            ? "md:col-start-2 md:col-end-13"
            : "md:col-start-4 md:col-end-13",
        )}
      >
        <header className="grid grid-cols-12 gap-6 pb-2">
          <div className="col-span-12 lg:col-span-5">
            <h1
              className={cn("text-3xl text-cinstit-brown mb-1", anton.className)}
            >
              Utilizatori
            </h1>
            <p className="text-cinstit-brown/70 font-medium">
              Gestioneaza utilizatorii, comenzi, adrese si activitate
            </p>
          </div>

          <div className="col-span-12 lg:col-span-7">
            <div className="grid grid-cols-3 max-[560px]:grid-cols-1 gap-2 w-full lg:max-w-[560px] lg:ml-auto">
              <StatChip label="Total" value={stats.total.toString()} />
              <StatChip label="Admin" value={stats.admins.toString()} />
              <StatChip
                label="User"
                value={stats.users.toString()}
                accent="text-[#4e1f00]"
              />
            </div>
          </div>

          <div className="col-span-12 grid grid-cols-12 gap-3 lg:gap-4 items-center">
            <div className="col-span-12 lg:col-span-8 relative min-w-0">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                <Search className="w-5 h-5 stroke-[2.5px]" />
              </div>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Cauta dupa email sau nume..."
                className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium shadow-sm"
              />
            </div>

            <div className="col-span-12 lg:col-span-4">
              <div className="flex items-center h-full">
                <label className="relative w-full">
                  <span className="sr-only">Rol</span>
                  <select
                    aria-label="Rol"
                    value={roleFilter}
                    onChange={(e) =>
                      setRoleFilter(e.target.value as RoleFilter)
                    }
                    className={cn(
                      "w-full appearance-none bg-white border-2 border-cinstit-brown/30 text-cinstit-brown px-5 py-3 rounded-full font-bold focus:outline-none focus:border-cinstit-brown transition-colors shadow-sm",
                      anton.className,
                    )}
                  >
                    {roleFilterOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                    <ChevronDown className="w-5 h-5 stroke-[3px]" />
                  </div>
                </label>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto space-y-4 mt-2 pt-4 border-t border-cinstit-brown/10">
          {filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-cinstit-brown/50">
              <Users className="w-16 h-16 mb-4" />
              <p className="text-lg font-medium">Nu exista utilizatori</p>
              <p className="text-sm">Incearca sa modifici filtrele</p>
            </div>
          ) : (
            sortedUsers.map((user) => {
              const isExpanded = expandedRows.includes(user.id);
              const isInactive = user.status !== "active";
              const userOrders = ordersByUserId.get(user.id) ?? [];

              return (
                <div
                  key={user.id}
                  className={cn(
                    "bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden transition-opacity",
                    isInactive && "opacity-60 grayscale",
                  )}
                >
                  <div
                    className={cn(
                      "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
                      isExpanded
                        ? "bg-cinstit-brown text-cinstit-secondary"
                        : "bg-white hover:bg-cinstit-highlight",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleRow(user.id)}
                      className="flex flex-col gap-3 flex-1 text-left min-w-0"
                    >
                      <div className="flex flex-col gap-3 min-w-0">
                        <p
                          className={cn(
                            "text-xs uppercase tracking-wide font-bold text-left",
                            isExpanded
                              ? "text-cinstit-secondary/70"
                              : "text-cinstit-brown/50",
                          )}
                        >
                          {roleLabels[user.role]} • {statusLabels[user.status]} •
                          ID {user.id}
                        </p>

                        <div className="flex items-center gap-4 min-w-0">
                          <div
                            className={cn(
                              "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                              isExpanded
                                ? "bg-cinstit-secondary/20"
                                : user.avatarColor,
                            )}
                          >
                            {isExpanded ? (
                              <User className="w-7 h-7 text-cinstit-secondary" />
                            ) : (
                              <span className="text-cinstit-brown font-semibold">
                                {(user.name ?? user.email)
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h2
                              className={cn(
                                "md:text-2xl text-xl wrap-break-word",
                                anton.className,
                              )}
                            >
                              {user.email}
                            </h2>
                            <p
                              className={cn(
                                "text-sm font-medium",
                                isExpanded
                                  ? "text-cinstit-secondary/80"
                                  : "text-cinstit-brown/70",
                              )}
                            >
                              {user.name ?? "-"} • Creat:{" "}
                              {formatDate(user.createdAt)} • Ultimul login:{" "}
                              {formatDate(user.lastLogin)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap md:gap-2 gap-1">
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-sm font-bold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "bg-cinstit-main text-cinstit-brown",
                          )}
                        >
                          Comenzi: {userOrders.length}
                        </span>
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-sm font-bold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "bg-cinstit-main text-cinstit-brown",
                          )}
                        >
                          Adrese: {user.addresses.length}
                        </span>
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-sm font-bold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "bg-cinstit-main text-cinstit-brown",
                          )}
                        >
                          Wishlist: {user.wishlist.length}
                        </span>
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-sm font-bold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "bg-cinstit-main text-cinstit-brown",
                          )}
                        >
                          Cos: {user.cart.length}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 flex-wrap justify-end md:justify-normal">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/utilizatori/${user.id}`);
                        }}
                        className={cn(
                          "p-2 rounded-full transition-colors",
                          isExpanded
                            ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "hover:bg-cinstit-highlight text-cinstit-brown",
                        )}
                        title="Vezi detalii"
                      >
                        <Users className="w-5 h-5" strokeWidth={2.5} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          alert("TODO: Editeaza utilizator");
                        }}
                        className={cn(
                          "p-2 rounded-full transition-colors",
                          isExpanded
                            ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "hover:bg-cinstit-highlight text-cinstit-brown",
                        )}
                        title="Editeaza utilizator"
                      >
                        <Edit3 className="w-5 h-5" strokeWidth={2.5} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (
                            confirm(
                              "Esti sigur ca vrei sa stergi acest utilizator?",
                            )
                          ) {
                            alert("TODO: Sterge utilizator");
                          }
                        }}
                        className={cn(
                          "p-2 rounded-full transition-colors",
                          isExpanded
                            ? "hover:bg-red-500/20 text-red-300"
                            : "hover:bg-red-100 text-red-500",
                        )}
                        title="Sterge utilizator"
                      >
                        <Trash2 className="w-5 h-5" strokeWidth={2.5} />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleRow(user.id)}
                        className={cn(
                          "p-2 rounded-full transition-colors ml-1",
                          isExpanded
                            ? "hover:bg-cinstit-secondary/20"
                            : "hover:bg-cinstit-highlight",
                        )}
                        title={isExpanded ? "Inchide" : "Vezi activitate"}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-6 h-6" strokeWidth={2.5} />
                        ) : (
                          <ChevronDown className="w-6 h-6" strokeWidth={2.5} />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-4 bg-cinstit-secondary/50 space-y-3">
                      <div className="-mx-4 px-4 overflow-x-auto">
                        <div className="min-w-[900px]">
                          <div className="grid grid-cols-12 gap-4 px-4 py-2 text-sm font-bold text-cinstit-brown/60 whitespace-nowrap">
                            <div className="col-span-4 flex items-center gap-2">
                              <ShoppingBag className="w-4 h-4" /> Comenzi
                            </div>
                            <div className="col-span-3 flex items-center gap-2">
                              <MapPin className="w-4 h-4" /> Adrese
                            </div>
                            <div className="col-span-3 flex items-center gap-2">
                              <Star className="w-4 h-4" /> Wishlist
                            </div>
                            <div className="col-span-2 flex items-center gap-2 justify-center">
                              <ShoppingCart className="w-4 h-4" /> Cos
                            </div>
                          </div>

                          <div className="grid grid-cols-12 gap-4">
                            <div className="col-span-4 space-y-2">
                              {userOrders.length === 0 ? (
                                <div className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4 text-sm text-cinstit-brown/60">
                                  Nu sunt comenzi.
                                </div>
                              ) : (
                                userOrders.slice(0, 3).map((order) => (
                                  <div
                                    key={order.id}
                                    className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4"
                                  >
                                    <p className="font-bold text-cinstit-brown">
                                      {order.number}
                                    </p>
                                    <p className="text-xs text-cinstit-brown/60">
                                      {formatDate(order.date)}
                                    </p>
                                    <div className="flex items-center justify-between mt-2">
                                      <p className="font-semibold text-cinstit-brown">
                                        {order.total}
                                      </p>
                                      <span
                                        className={cn(
                                          "text-[0.65rem] px-3 py-1 rounded-full uppercase font-semibold",
                                          orderStatusMap[
                                            order.status as keyof typeof orderStatusMap
                                          ].color,
                                        )}
                                      >
                                        {
                                          orderStatusMap[
                                            order.status as keyof typeof orderStatusMap
                                          ].label
                                        }
                                      </span>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>

                            <div className="col-span-3 space-y-2">
                              {user.addresses.length === 0 ? (
                                <div className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4 text-sm text-cinstit-brown/60">
                                  Nicio adresa.
                                </div>
                              ) : (
                                user.addresses.slice(0, 2).map((address) => (
                                  <div
                                    key={address.id}
                                    className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4"
                                  >
                                    <p className="font-bold text-cinstit-brown">
                                      {address.label}
                                    </p>
                                    <p className="text-xs text-cinstit-brown/60">
                                      {address.city}
                                    </p>
                                    <p className="text-sm text-cinstit-brown/70 mt-1 line-clamp-2">
                                      {address.addressLine}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>

                            <div className="col-span-3 space-y-2">
                              {user.wishlist.length === 0 ? (
                                <div className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4 text-sm text-cinstit-brown/60">
                                  Wishlist gol.
                                </div>
                              ) : (
                                user.wishlist.slice(0, 2).map((item) => (
                                  <div
                                    key={item.id}
                                    className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4"
                                  >
                                    <p className="font-bold text-cinstit-brown">
                                      {item.name}
                                    </p>
                                    <p className="text-xs text-cinstit-brown/60">
                                      #{item.id}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>

                            <div className="col-span-2 space-y-2">
                              {user.cart.length === 0 ? (
                                <div className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4 text-sm text-cinstit-brown/60 text-center">
                                  Gol
                                </div>
                              ) : (
                                user.cart.slice(0, 2).map((item) => (
                                  <div
                                    key={item.id}
                                    className="bg-white rounded-xl border border-cinstit-brown/10 px-4 py-4 text-center"
                                  >
                                    <p className="font-bold text-cinstit-brown">
                                      {item.qty}x
                                    </p>
                                    <p className="text-xs text-cinstit-brown/60 line-clamp-2">
                                      {item.name}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/dashboard/utilizatori/${user.id}`)
                            }
                            className="mt-3 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
                          >
                            <ChevronDown className="w-4 h-4" /> Vezi pagina
                            utilizatorului
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

    </div>
  );
}
