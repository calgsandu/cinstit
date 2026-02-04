"use client";

import { cn } from "@/lib/utils";
import { StatChip } from "@/components/admin/StatChip";
import { useUsersList } from "@/features/users/context/UsersListContext";

type UsersListHeaderProps = {
  titleClassName: string;
};

export function UsersListHeader({ titleClassName }: UsersListHeaderProps) {
  const { stats } = useUsersList();

  return (
    <header className="grid grid-cols-12 gap-6 pb-2">
      <div className="col-span-12 lg:col-span-5">
        <h1 className={cn("text-3xl text-cinstit-brown mb-1", titleClassName)}>
          Utilizatori
        </h1>
        <p className="text-cinstit-brown/70 font-medium">
          Gestioneaza clientii, rolurile si activitatea
        </p>
      </div>

      <div className="col-span-12 lg:col-span-7">
        <div className="grid grid-cols-3 max-[560px]:grid-cols-1 gap-2 w-full lg:max-w-[560px] lg:ml-auto">
          <StatChip label="Total" value={stats.total.toString()} />
          <StatChip label="Admini" value={stats.admins.toString()} />
          <StatChip
            label="Blocati"
            value={stats.blocked.toString()}
            accent="text-red-600"
          />
        </div>
      </div>
    </header>
  );
}
