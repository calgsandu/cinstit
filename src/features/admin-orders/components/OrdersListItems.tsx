"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Package,
  Receipt,
  Truck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useOrdersList } from "@/features/admin-orders/context/OrdersListContext";
import { orderStatusMap } from "@/features/orders";
import { formatDateTime, formatMoney } from "@/features/orders";
import type { AdminOrder } from "@/features/orders";
import { EmptyState } from "@/components/admin/EmptyState";
import { adminGhostButtonClass } from "@/components/admin/admin-ui";

type OrdersListItemsProps = {
  titleClassName: string;
};

const computeItemsCount = (order: AdminOrder) =>
  order.items.reduce((sum, item) => sum + item.cantitate, 0);

export function OrdersListItems({ titleClassName }: OrdersListItemsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    sortedOrders,
    setSearchTerm,
    setStatusFilter,
    setDateFilter,
  } = useOrdersList();
  const handleClearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setDateFilter("all");
    router.replace(pathname);
  };

  return (
    <div className="space-y-4 md:flex-1 md:overflow-y-auto md:pr-2">
      {sortedOrders.length === 0 ? (
        <EmptyState
          title="Nu exista comenzi pentru filtrele curente."
          description="Reseteaza filtrele pentru a vedea din nou toate comenzile."
          action={
            <button
              type="button"
              onClick={handleClearFilters}
              className={adminGhostButtonClass}
            >
              Reseteaza filtrele
            </button>
          }
        />
      ) : (
        sortedOrders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            titleClassName={titleClassName}
          />
        ))
      )}
    </div>
  );
}

type OrderCardProps = {
  order: AdminOrder;
  titleClassName: string;
};

function OrderCard({ order, titleClassName }: OrderCardProps) {
  const { expandedRows, toggleRow } = useOrdersList();

  const isExpanded = expandedRows.includes(order.id);
  const statusMeta = orderStatusMap[order.status];
  const itemsCount = computeItemsCount(order);

  return (
    <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden">
      <div
        className={cn(
          "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
          isExpanded
            ? "bg-cinstit-brown text-cinstit-secondary"
            : "bg-white hover:bg-cinstit-highlight",
        )}
      >
        <button
          onClick={() => toggleRow(order.id)}
          className="flex flex-col gap-2 flex-1 text-left"
        >
          <p
            className={cn(
              "text-xs uppercase tracking-[0.3em] font-semibold",
              isExpanded
                ? "text-cinstit-secondary/70"
                : "text-cinstit-brown/50",
            )}
          >
            Comanda #{order.id}
          </p>
          <h2 className={cn("text-xl md:text-2xl", titleClassName)}>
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
            {formatDateTime(order.createdAt)} •{" "}
            {order.customerName ?? (order.esteGuest ? order.emailVizitator : null) ?? order.userId ?? "-"}
            {order.customerEmail && order.customerEmail !== order.customerName ? ` • ${order.customerEmail}` : ""}
          </p>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
              statusMeta.color,
            )}
          >
            {statusMeta.label}
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-cinstit-main text-cinstit-brown">
            {itemsCount} buc
          </span>
          <Link
            href={`/dashboard/comenzi/${order.id}`}
            className={cn(
              "px-3 py-1 rounded-full text-sm font-bold",
              isExpanded
                ? "bg-cinstit-secondary text-cinstit-brown"
                : "bg-cinstit-main text-cinstit-brown",
            )}
          >
            Detalii
          </Link>
          <button
            onClick={() => toggleRow(order.id)}
            className={cn(
              "p-2 rounded-full transition-colors",
              isExpanded
                ? "hover:bg-cinstit-secondary/20"
                : "hover:bg-cinstit-highlight",
            )}
            title={isExpanded ? "Inchide" : "Vezi detalii"}
          >
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" strokeWidth={2.5} />
            ) : (
              <ChevronDown className="w-5 h-5" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </div>

      {isExpanded && <OrderExpanded order={order} itemsCount={itemsCount} />}
    </div>
  );
}

type OrderExpandedProps = {
  order: AdminOrder;
  itemsCount: number;
};

function OrderExpanded({ order, itemsCount }: OrderExpandedProps) {
  return (
    <div className="p-4 bg-cinstit-secondary/60 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <User className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Client</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {order.customerName ?? (order.esteGuest ? order.emailVizitator : null) ?? order.userId ?? "-"}
            </p>
            {order.customerEmail ? (
              <p className="text-xs text-cinstit-brown/60">{order.customerEmail}</p>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <Receipt className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Plata</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {order.plati[0]?.status ?? "-"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <Truck className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Livrare</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {order.livrare?.status ?? "-"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <Package className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Articole</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {itemsCount} buc
            </p>
          </div>
        </div>
      </div>

      <div className="border border-cinstit-brown/10 rounded-xl overflow-hidden">
        <div className="bg-white px-4 py-3 text-xs uppercase tracking-[0.3em] text-cinstit-brown/60 font-semibold">
          Produse
        </div>
        <div className="divide-y divide-cinstit-brown/10 bg-white">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-cinstit-brown">
                  {item.numeProdusSnapshot}
                </p>
                <p className="text-xs text-cinstit-brown/60">
                  SKU: {item.skuProdusSnapshot}
                </p>
              </div>
              <div className="text-sm text-cinstit-brown/70">
                {item.cantitate} x {formatMoney(item.pretUnitar)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
