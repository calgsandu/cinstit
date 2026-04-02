"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { StatChip } from "@/components/admin/StatChip";
import { useUsersList } from "@/features/admin-users/context/UsersListContext";
import {
  adminSecondaryButtonClass,
  adminSubtitleClass,
  adminTitleClass,
} from "@/components/admin/admin-ui";

type UsersListHeaderProps = {
  titleClassName: string;
};

export function UsersListHeader({ titleClassName }: UsersListHeaderProps) {
  const { stats } = useUsersList();

  return (
    <header className="grid grid-cols-12 gap-3 sm:gap-6 pb-1 sm:pb-2">
      <div className="col-span-12 lg:col-span-5">
        <h1 className={cn(adminTitleClass, titleClassName)}>
          Utilizatori
        </h1>
        <p className={adminSubtitleClass}>
          Gestioneaza clientii, rolurile si activitatea
        </p>
        <div className="mt-4">
          <Link
            href="/dashboard/newsletter"
            className={cn(adminSecondaryButtonClass, "w-full sm:w-auto")}
          >
            Vezi newsletter
          </Link>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-7">
        <div className="grid grid-cols-3 gap-1 sm:gap-2 w-full lg:max-w-[560px] lg:ml-auto">
          <StatChip label="Total" value={stats.total.toString()} />
          <StatChip label="Admini" value={stats.admins.toString()} />
          <StatChip
            label="Blocati"
            value={stats.banned.toString()}
            accent="text-red-600"
          />
        </div>
      </div>
    </header>
  );
}
