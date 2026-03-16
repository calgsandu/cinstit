"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Plus,
  Store,
  Truck,
  Users,
  Menu,
  ListChecksIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useSidemenu } from "@/components/admin/SidemenuContext";

const menuItems = [
  {
    name: "Pagina principala",
    href: "/dashboard",
    icon: Home,
  },
  {
    name: "Adauga produs",
    href: "/dashboard/produse/adauga",
    icon: Plus,
  },
  {
    name: "Vezi toate produsele",
    href: "/dashboard/produse/vizualizare",
    icon: Store,
  },
  {
    name: "Vezi comenzile",
    href: "/dashboard/comenzi",
    icon: Truck,
  },
  {
    name: "Vezi utilizatorii",
    href: "/dashboard/utilizatori",
    icon: Users,
  },
  {
    name: "Vezi categoriile",
    href: "/dashboard/categorii",
    icon: ListChecksIcon,
  },
];

const Sidemenu = () => {
  const pathname = usePathname();
  const { isCollapsed, setIsCollapsed } = useSidemenu();

  return (
    <div
      className={cn(
        "bg-cinstit-secondary rounded-2xl border-2 flex h-full min-h-[500px] flex-col shadow-lg border-cinstit-brown transition-all duration-300 ease-in-out relative overflow-hidden",
        isCollapsed ? "w-full" : "w-full",
      )}
    >
      {/* Toggle Button */}
      <div
        className={cn(
          "absolute top-4 z-20 transition-all duration-300",
          isCollapsed ? "left-1/2 -translate-x-1/2" : "left-4",
        )}
      >
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 hover:bg-cinstit-highlight rounded-lg text-cinstit-brown transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Logo Section */}
      <div
        className={cn(
          "p-8 pb-10 transition-all duration-300",
          isCollapsed ? "opacity-0 invisible h-0 p-0" : "opacity-100 visible",
        )}
      >
        <div className="flex items-center justify-center pt-8">
          <div className="relative h-[68px] w-[108px] sm:h-[90px] sm:w-[138px]">
            <Link href="/dashboard" className="relative block h-full w-full">
              <Image
                src="/abcd.png"
                alt="Cinstit"
                fill
                sizes="(max-width: 640px) 108px, 138px"
                className="object-contain"
                priority
              />
            </Link>
          </div>
        </div>
      </div>

      {/* Spacer for collapsed state to push nav down a bit if needed */}
      <div
        className={cn(
          "transition-all duration-300",
          isCollapsed ? "h-20" : "h-0",
        )}
      />

      <nav
        className={cn(
          "flex flex-col w-full px-4 pb-8 gap-2 flex-1",
          isCollapsed ? "items-center" : "",
        )}
      >
        {menuItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center py-3 transition-all duration-200 rounded-lg",
                isCollapsed ? "justify-center px-3 gap-0" : "px-4 gap-3",
                isActive ? "bg-cinstit-main" : "hover:bg-cinstit-highlight",
              )}
              title={isCollapsed ? item.name : undefined}
            >
              <item.icon
                className={cn(
                  "w-5 h-5 transition-colors shrink-0",
                  "text-cinstit-brown",
                )}
                strokeWidth={2.5}
              />
              <span
                className={cn(
                  "text-sm uppercase tracking-wide text-cinstit-brown whitespace-nowrap transition-all duration-300 overflow-hidden",
                  "font-anton",
                  isCollapsed ? "w-0 opacity-0" : "w-auto opacity-100",
                )}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidemenu;
