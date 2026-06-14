import type { LucideIcon } from "lucide-react";
import {
  Gamepad2,
  Home,
  Mail,
  Images,
  ListChecksIcon,
  Plus,
  Store,
  Truck,
  Users,
} from "lucide-react";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  matchPrefix?: string;
  excludePrefixes?: string[];
};

export const adminNavItems: AdminNavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    label: "Produse",
    href: "/dashboard/produse/vizualizare",
    icon: Store,
    matchPrefix: "/dashboard/produse",
    excludePrefixes: ["/dashboard/produse/adauga"],
  },
  {
    label: "Adaugă produs",
    href: "/dashboard/produse/adauga",
    icon: Plus,
    matchPrefix: "/dashboard/produse/adauga",
  },
  {
    label: "Categorii",
    href: "/dashboard/categorii",
    icon: ListChecksIcon,
  },
  {
    label: "Campanii",
    href: "/dashboard/campanii",
    icon: Images,
  },
  {
    label: "Comenzi",
    href: "/dashboard/comenzi",
    icon: Truck,
  },
  {
    label: "Utilizatori",
    href: "/dashboard/utilizatori",
    icon: Users,
  },
  {
    label: "Newsletter",
    href: "/dashboard/newsletter",
    icon: Mail,
  },
  {
    label: "Flappy Cinstit",
    href: "/dashboard/joc",
    icon: Gamepad2,
  },
];

export const adminPrimaryAction: AdminNavItem = {
  label: "Adaugă produs",
  href: "/dashboard/produse/adauga",
  icon: Plus,
  matchPrefix: "/dashboard/produse/adauga",
};

const adminContextItems: AdminNavItem[] = [];

const matchesItem = (pathname: string, item: AdminNavItem) => {
  if (item.excludePrefixes?.some((prefix) => pathname.startsWith(prefix))) {
    return false;
  }

  if (item.matchPrefix) {
    return pathname.startsWith(item.matchPrefix);
  }

  if (item.href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname.startsWith(item.href);
};

export function isAdminNavItemActive(pathname: string, item: AdminNavItem) {
  return matchesItem(pathname, item);
}

export function getAdminActiveItem(pathname: string) {
  const activeItem = [
    adminPrimaryAction,
    ...adminNavItems,
    ...adminContextItems,
  ].find((item) => matchesItem(pathname, item));

  return activeItem ?? adminNavItems[0];
}
