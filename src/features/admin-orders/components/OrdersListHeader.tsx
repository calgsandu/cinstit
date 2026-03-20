"use client";

import Link from "next/link";
import { CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatChip } from "@/components/admin/StatChip";
import { useOrdersList } from "@/features/admin-orders/context/OrdersListContext";
import {
  adminGhostButtonClass,
  adminSubtitleClass,
  adminTitleClass,
} from "@/components/admin/admin-ui";

type OrdersListHeaderProps = {
  titleClassName: string;
};

export function OrdersListHeader({ titleClassName }: OrdersListHeaderProps) {
  const { stats } = useOrdersList();

  return (
    <header className="grid grid-cols-12 gap-3 sm:gap-6 pb-1 sm:pb-2">
      <div className="col-span-12 lg:col-span-5">
        <h1 className={cn(adminTitleClass, titleClassName)}>Comenzi</h1>
        <p className={adminSubtitleClass}>
          Gestioneaza comenzile, itemele, livrarile si platile
        </p>
      </div>

      <div className="col-span-12 lg:col-span-7">
        <div className="mb-3 flex justify-start lg:justify-end">
          <Link
            href="/dashboard/plati"
            className={cn(adminGhostButtonClass, "gap-2 text-sm")}
          >
            <CreditCard className="h-4 w-4" />
            Plati
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-1 sm:gap-2 w-full lg:max-w-[560px] lg:ml-auto">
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
    </header>
  );
}
