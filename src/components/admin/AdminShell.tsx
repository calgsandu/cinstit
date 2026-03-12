"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/components/admin/SidemenuContext";
import Sidemenu from "@/components/admin/Sidemenu";

type AdminGridProps = {
  children: ReactNode;
  className?: string;
};

type AdminPanelProps = {
  children: ReactNode;
  className?: string;
};

export function AdminGrid({ children, className }: AdminGridProps) {
  const { isCollapsed } = useSidemenu();

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
        className,
      )}
    >
      <div
        className={cn(
          "transition-all duration-300 row-span-2 h-full",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4",
        )}
      >
        <Sidemenu />
      </div>

      {children}
    </div>
  );
}

export function AdminPanel({ children, className }: AdminPanelProps) {
  const { isCollapsed } = useSidemenu();

  return (
    <section
      className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl flex flex-col shadow-sm relative",
        isCollapsed ? "col-span-10" : "col-span-12",
        "md:row-start-1 md:row-end-6",
        isCollapsed
          ? "md:col-start-2 md:col-end-13"
          : "md:col-start-4 md:col-end-13",
        className,
      )}
    >
      {children}
    </section>
  );
}
