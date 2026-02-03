"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Anton } from "next/font/google";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import {
  Search,
  Truck,
  ChevronDown,
  ChevronUp,
  Receipt,
  User,
  Package,
} from "lucide-react";
import type { AdminOrder, StatusFilter } from "@/features/orders/types";
import { orderStatusMap } from "@/features/orders/constants";
import { formatDateTime, formatMoney } from "@/features/orders/utils";
import { mockOrders } from "@/features/orders/mocks";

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

const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tot" },
  { value: "in_asteptare", label: "In asteptare" },
  { value: "platita", label: "Platita" },
  { value: "in_livrare", label: "In livrare" },
  { value: "finalizata", label: "Finalizata" },
  { value: "anulata", label: "Anulata" },
  { value: "in_retur", label: "In retur" },
];

const computeItemsCount = (order: AdminOrder) =>
  order.items.reduce((sum, item) => sum + item.cantitate, 0);

type DateFilter = "all" | "today" | "week" | "month";

const dateFilterOptions: { value: DateFilter; label: string }[] = [
  { value: "all", label: "Oricand" },
  { value: "today", label: "Azi" },
  { value: "week", label: "Saptamana" },
  { value: "month", label: "Luna" },
];

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const startOfWeekMonday = (date: Date) => {
  const day = date.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day; // shift to Monday
  const monday = new Date(date);
  monday.setDate(date.getDate() + diff);
  return startOfDay(monday);
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isCollapsed } = useSidemenu();
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? "",
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [expandedRows, setExpandedRows] = useState<number[]>([]);

  const toggleRow = (id: number) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const filteredOrders = useMemo(() => {
    return mockOrders.filter((order) => {
      const searchable = [
        String(order.id),
        order.userId ?? "",
        order.emailVizitator ?? "",
        order.telefon ?? "",
        order.items.map((i) => i.numeProdusSnapshot).join(" "),
        order.items.map((i) => i.skuProdusSnapshot).join(" "),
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

        // month
        return (
          createdAtTime >=
          new Date(now.getFullYear(), now.getMonth(), 1).getTime()
        );
      })();

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [searchTerm, statusFilter, dateFilter]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [filteredOrders]);

  const stats = useMemo(() => {
    const total = mockOrders.length;
    const pending = mockOrders.filter(
      (o) => o.status === "in_asteptare",
    ).length;
    const inDelivery = mockOrders.filter(
      (o) => o.status === "in_livrare",
    ).length;
    return { total, pending, inDelivery };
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
              className={cn(
                "text-3xl text-cinstit-brown mb-1",
                anton.className,
              )}
            >
              Comenzi
            </h1>
            <p className="text-cinstit-brown/70 font-medium">
              Gestioneaza comenzile, itemele, livrarile si platile
            </p>
          </div>

          <div className="col-span-12 lg:col-span-7">
            <div className="grid grid-cols-3 max-[560px]:grid-cols-1 gap-2 w-full lg:max-w-[560px] lg:ml-auto">
              <StatChip label="Total" value={stats.total.toString()} />
              <StatChip
                label="In asteptare"
                value={stats.pending.toString()}
                accent="text-amber-900"
              />
              <StatChip
                label="In livrare"
                value={stats.inDelivery.toString()}
                accent="text-blue-800"
              />
            </div>
          </div>

          <div className="col-span-12 grid grid-cols-12 gap-3 lg:gap-4 items-center">
            <div className="col-span-12 lg:col-span-7 relative min-w-0">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                <Search className="w-5 h-5 stroke-[2.5px]" />
              </div>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Cauta dupa ID, user, email, telefon, produs, SKU, oras..."
                className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium shadow-sm"
              />
            </div>

            <div className="col-span-12 lg:col-span-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="flex items-center h-full">
                  <label className="relative w-full">
                    <span className="sr-only">Perioada</span>
                    <select
                      aria-label="Perioada"
                      value={dateFilter}
                      onChange={(e) =>
                        setDateFilter(e.target.value as DateFilter)
                      }
                      className={cn(
                        "w-full appearance-none bg-white border-2 border-cinstit-brown/30 text-cinstit-brown px-5 py-3 rounded-full font-bold focus:outline-none focus:border-cinstit-brown transition-colors shadow-sm",
                        anton.className,
                      )}
                    >
                      {dateFilterOptions.map((option) => (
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

                <div className="flex items-center h-full">
                  <label className="relative w-full">
                    <span className="sr-only">Status</span>
                    <select
                      aria-label="Status"
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as StatusFilter)
                      }
                      className={cn(
                        "w-full appearance-none bg-white border-2 border-cinstit-brown/30 text-cinstit-brown px-5 py-3 rounded-full font-bold focus:outline-none focus:border-cinstit-brown transition-colors shadow-sm",
                        anton.className,
                      )}
                    >
                      {statusFilterOptions.map((option) => (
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
          </div>
        </header>

        <div className="flex-1 overflow-y-auto space-y-4 mt-2 pt-4 border-t border-cinstit-brown/10">
          {sortedOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-cinstit-brown/50">
              <Truck className="w-16 h-16 mb-4" />
              <p className="text-lg font-medium">Nu exista comenzi</p>
              <p className="text-sm">Incearca sa modifici filtrele</p>
            </div>
          ) : (
            sortedOrders.map((order) => {
              const isExpanded = expandedRows.includes(order.id);
              const statusMeta = orderStatusMap[order.status];
              const itemsCount = computeItemsCount(order);
              const contact = order.esteGuest
                ? (order.emailVizitator ?? "-")
                : (order.userId ?? "-");

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden"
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
                      onClick={() => toggleRow(order.id)}
                      className="flex flex-col gap-2 flex-1 text-left min-w-0"
                    >
                      <p
                        className={cn(
                          "text-xs uppercase tracking-wide font-bold text-left",
                          isExpanded
                            ? "text-cinstit-secondary/70"
                            : "text-cinstit-brown/50",
                        )}
                      >
                        Comanda #{order.id} • {formatDateTime(order.createdAt)}
                      </p>

                      <div className="flex items-center gap-4 min-w-0">
                        <div
                          className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                            isExpanded
                              ? "bg-cinstit-secondary/20"
                              : "bg-cinstit-main",
                          )}
                        >
                          <Receipt
                            className={cn(
                              "w-7 h-7",
                              isExpanded
                                ? "text-cinstit-secondary"
                                : "text-cinstit-brown",
                            )}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h2
                            className={cn(
                              "md:text-2xl text-xl word-break-words",
                              anton.className,
                            )}
                          >
                            {formatMoney(order.total)}
                          </h2>
                          <p
                            className={cn(
                              "text-sm font-medium",
                              isExpanded
                                ? "text-cinstit-secondary/80"
                                : "text-cinstit-brown/70",
                            )}
                          >
                            {order.esteGuest ? "Guest" : "User"}: {contact} •{" "}
                            {order.telefon ?? "-"} • {itemsCount} buc
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-semibold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : statusMeta.color,
                          )}
                        >
                          {statusMeta.label}
                        </span>
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-semibold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "bg-cinstit-main text-cinstit-brown",
                          )}
                        >
                          Iteme: {order.items.length}
                        </span>
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-semibold",
                            isExpanded
                              ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "bg-cinstit-main text-cinstit-brown",
                          )}
                        >
                          Plati: {order.plati.length}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/dashboard/comenzi/${order.id}`)
                        }
                        className={cn(
                          "px-4 py-2 rounded-full border font-semibold text-sm transition",
                          isExpanded
                            ? "border-cinstit-secondary/40 text-cinstit-secondary hover:bg-cinstit-secondary/10"
                            : "border-cinstit-brown/30 text-cinstit-brown hover:bg-cinstit-highlight",
                        )}
                      >
                        Detalii
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleRow(order.id)}
                        className={cn(
                          "p-2 rounded-full border transition",
                          isExpanded
                            ? "border-cinstit-secondary/40 text-cinstit-secondary hover:bg-cinstit-secondary/10"
                            : "border-cinstit-brown/30 text-cinstit-brown hover:bg-cinstit-highlight",
                        )}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-4 md:px-6 py-5 bg-cinstit-highlight/40 border-t border-cinstit-brown/10">
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-12 md:col-span-4 rounded-2xl border border-cinstit-brown/10 bg-white p-4">
                          <div className="flex items-center gap-2 text-cinstit-brown mb-2">
                            <User className="w-4 h-4" />
                            <p className="text-xs uppercase tracking-[0.3em] font-bold">
                              Client
                            </p>
                          </div>
                          <p className="text-sm font-semibold text-cinstit-brown break-all">
                            {order.esteGuest ? "Guest" : "User"}: {contact}
                          </p>
                          <p className="text-sm text-cinstit-brown/70">
                            Telefon: {order.telefon ?? "-"}
                          </p>
                          <p className="text-sm text-cinstit-brown/70">
                            Adresa:{" "}
                            {order.adresa
                              ? `${order.adresa.oras}, ${order.adresa.strada}`
                              : "-"}
                          </p>
                        </div>

                        <div className="col-span-12 md:col-span-4 rounded-2xl border border-cinstit-brown/10 bg-white p-4">
                          <div className="flex items-center gap-2 text-cinstit-brown mb-2">
                            <Package className="w-4 h-4" />
                            <p className="text-xs uppercase tracking-[0.3em] font-bold">
                              Iteme
                            </p>
                          </div>
                          <div className="space-y-2">
                            {order.items.slice(0, 3).map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between gap-3 border border-cinstit-brown/10 rounded-xl px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-cinstit-brown truncate">
                                    {item.numeProdusSnapshot}
                                  </p>
                                  <p className="text-xs text-cinstit-brown/60 truncate">
                                    SKU: {item.skuProdusSnapshot} • Varianta ID{" "}
                                    {item.variantaProdusId}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-sm font-semibold text-cinstit-brown">
                                    {item.cantitate}x
                                  </p>
                                  <p className="text-xs text-cinstit-brown/60">
                                    {formatMoney(item.pretUnitar)}
                                  </p>
                                </div>
                              </div>
                            ))}
                            {order.items.length > 3 && (
                              <p className="text-xs text-cinstit-brown/60">
                                +{order.items.length - 3} iteme
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="col-span-12 md:col-span-4 rounded-2xl border border-cinstit-brown/10 bg-white p-4">
                          <div className="flex items-center gap-2 text-cinstit-brown mb-2">
                            <Truck className="w-4 h-4" />
                            <p className="text-xs uppercase tracking-[0.3em] font-bold">
                              Total
                            </p>
                          </div>
                          <div className="space-y-1 text-sm text-cinstit-brown/80">
                            <div className="flex items-center justify-between">
                              <span>Subtotal</span>
                              <span className="font-semibold text-cinstit-brown">
                                {formatMoney(order.subtotal)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Discount</span>
                              <span className="font-semibold text-cinstit-brown">
                                {formatMoney(order.discount)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Taxa</span>
                              <span className="font-semibold text-cinstit-brown">
                                {formatMoney(order.taxa)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-cinstit-brown/10">
                              <span className="font-semibold">Total</span>
                              <span
                                className={cn("font-bold", anton.className)}
                              >
                                {formatMoney(order.total)}
                              </span>
                            </div>
                          </div>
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
