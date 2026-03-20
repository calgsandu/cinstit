"use client";

import type { ReactNode } from "react";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/components/admin/SidemenuContext";
import Sidemenu from "@/components/admin/Sidemenu";
import { getAdminActiveItem } from "@/components/admin/admin-navigation";
import {
  adminFloatingSurfaceClass,
  adminSurfaceClass,
} from "@/components/admin/admin-theme";

type AdminGridProps = {
  children: ReactNode;
  className?: string;
};

type AdminPanelProps = {
  children: ReactNode;
  className?: string;
};

export function AdminGrid({ children, className }: AdminGridProps) {
  const pathname = usePathname();
  const { isDesktopExpanded, toggleMobileNav } = useSidemenu();
  const activeItem = getAdminActiveItem(pathname);

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-4 transition-all duration-300 md:grid md:items-start md:gap-5",
        isDesktopExpanded
          ? "md:grid-cols-[16rem_minmax(0,1fr)]"
          : "md:grid-cols-[5.75rem_minmax(0,1fr)]",
      )}
    >
      <div className="hidden md:block">
        <div className="fixed left-6 top-6 z-30">
          <Sidemenu />
        </div>
      </div>

      <div className="min-w-0">
        <div
          className={cn(
            adminFloatingSurfaceClass,
            "mb-4 flex items-center justify-between rounded-[1.75rem] px-4 py-3 md:hidden",
          )}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-cinstit-brown">
              {activeItem.label}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMobileNav}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white text-cinstit-brown transition hover:bg-cinstit-secondary/80"
              aria-label="Deschide navigarea"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div
          className={cn(
            "grid grid-cols-12 auto-rows-auto gap-4 md:gap-5",
            className,
          )}
        >
          {children}
        </div>
      </div>

      <Sidemenu mobile />
    </div>
  );
}

export function AdminPanel({ children, className }: AdminPanelProps) {
  return (
    <section
      className={cn(
        adminSurfaceClass,
        "relative col-span-12 flex flex-col overflow-hidden",
        className,
      )}
    >
      {children}
    </section>
  );
}
