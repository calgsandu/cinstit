"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Calendar,
  MapPin,
  ShoppingCart,
  Shield,
  User,
  MailCheck,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminUser } from "@/features/admin-users/types";
import { useUsersList } from "@/features/admin-users/context/UsersListContext";
import {
  banColors,
  banLabels,
  roleLabels,
} from "@/features/admin-users/constants";
import { formatDate } from "@/features/admin-users/utils";
import { orderStatusMap } from "@/features/orders";
import type { OrderStatus } from "@/features/orders";
import { EmptyState } from "@/components/admin/EmptyState";
import { adminGhostButtonClass } from "@/components/admin/admin-ui";
import { changeUserRoleAction } from "@/features/admin-users/actions";

type UsersListItemsProps = {
  titleClassName: string;
};

export function UsersListItems({ titleClassName }: UsersListItemsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { filteredUsers, setSearchTerm, setRoleFilter } = useUsersList();
  const handleClearFilters = () => {
    setSearchTerm("");
    setRoleFilter("all");
    router.replace(pathname);
  };

  return (
    <div className="space-y-4 md:flex-1 md:overflow-y-auto md:pr-2">
      {filteredUsers.length === 0 ? (
        <EmptyState
          title="Nu exista utilizatori pentru filtrele curente."
          description="Reseteaza filtrele pentru a vedea din nou toti utilizatorii."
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
        filteredUsers.map((user) => (
          <UserCard key={user.id} user={user} titleClassName={titleClassName} />
        ))
      )}
    </div>
  );
}

type UserCardProps = {
  user: AdminUser;
  titleClassName: string;
};

function UserCard({ user, titleClassName }: UserCardProps) {
  const { expandedRows, toggleRow, ordersByUserId } = useUsersList();
  const [isRolePending, startRoleTransition] = useTransition();

  const isExpanded = expandedRows.includes(user.id);
  const isBlocked = user.banned;
  const ordersList = ordersByUserId.get(user.id) ?? [];

  const handleRoleToggle = () => {
    const newRole = user.role === "admin" ? "user" : "admin";
    startRoleTransition(async () => {
      await changeUserRoleAction({ userId: user.id, role: newRole });
    });
  };

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden transition-opacity",
        isBlocked && "opacity-60 grayscale",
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
          onClick={() => toggleRow(user.id)}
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
            ID {user.id}
          </p>
          <h2 className={cn("text-xl md:text-2xl", titleClassName)}>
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
            {user.name ?? "-"} • {roleLabels[user.role]} •{" "}
            {banLabels[String(user.banned) as "true" | "false"]}
          </p>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRoleToggle}
            disabled={isRolePending}
            className={cn(
              "px-3 py-1 rounded-full text-sm font-bold transition disabled:opacity-60",
              user.role === "admin"
                ? "bg-cinstit-red/15 text-cinstit-red hover:bg-cinstit-red/25"
                : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200",
            )}
          >
            {isRolePending ? "..." : user.role === "admin" ? "Fa User" : "Fa Admin"}
          </button>
          <Link
            href={`/dashboard/utilizatori/${user.id}`}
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
            onClick={() => toggleRow(user.id)}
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

      {isExpanded && <UserExpanded user={user} ordersList={ordersList} />}
    </div>
  );
}

type UserExpandedProps = {
  user: AdminUser;
  ordersList: {
    id: number;
    number: string;
    total: string;
    date: string;
    status: OrderStatus;
  }[];
};

function UserExpanded({ user, ordersList }: UserExpandedProps) {
  const addresses = user.addresses ?? [];
  const wishlist = user.wishlist ?? [];
  const cart = user.cart ?? [];

  return (
    <div className="p-4 bg-cinstit-secondary/60 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <User className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Rol</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {roleLabels[user.role]}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <Shield className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Status</p>
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border",
                banColors[String(user.banned) as "true" | "false"],
              )}
            >
              {banLabels[String(user.banned) as "true" | "false"]}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
          <MailCheck className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Email verificat</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {user.emailVerified ? "Da" : "Nu"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 border border-cinstit-brown/10">
          <h3 className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60 font-semibold mb-3">
            Adrese
          </h3>
          <div className="space-y-2">
            {addresses.length === 0 && (
              <p className="text-sm text-cinstit-brown/60">Fara adrese</p>
            )}
            {addresses.map((address) => (
              <div
                key={address.id}
                className="flex items-center gap-2 text-sm text-cinstit-brown"
              >
                <MapPin className="w-3 h-3 text-cinstit-brown/60" />
                {address.label}: {address.city}
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-cinstit-brown/10">
          <h3 className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60 font-semibold mb-3">
            Wishlist
          </h3>
          <div className="space-y-2">
            {wishlist.length === 0 && (
              <p className="text-sm text-cinstit-brown/60">Lista goala</p>
            )}
            {wishlist.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 text-sm text-cinstit-brown"
              >
                <Star className="w-3 h-3 text-cinstit-brown/60" />
                {item.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 border border-cinstit-brown/10">
          <h3 className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60 font-semibold mb-3">
            Cos
          </h3>
          <div className="space-y-2">
            {cart.length === 0 && (
              <p className="text-sm text-cinstit-brown/60">Cos gol</p>
            )}
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 text-sm text-cinstit-brown"
              >
                <ShoppingCart className="w-3 h-3 text-cinstit-brown/60" />
                {item.name} x {item.qty}
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-cinstit-brown/10">
          <h3 className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60 font-semibold mb-3">
            Comenzi recente
          </h3>
          <div className="space-y-2">
            {ordersList.length === 0 && (
              <p className="text-sm text-cinstit-brown/60">Nu exista comenzi</p>
            )}
            {ordersList.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between text-sm text-cinstit-brown"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{order.number}</span>
                  <span
                    className={cn(
                      "text-xs px-2 py-0.5 rounded-full",
                      orderStatusMap[order.status].color,
                    )}
                  >
                    {orderStatusMap[order.status].label}
                  </span>
                </div>
                <span className="text-cinstit-brown/60">{order.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3 border border-cinstit-brown/10">
          <Calendar className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Creat la</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3 border border-cinstit-brown/10">
          <Calendar className="w-5 h-5 text-cinstit-brown/60" />
          <div>
            <p className="text-xs text-cinstit-brown/60">Actualizat la</p>
            <p className="text-sm font-semibold text-cinstit-brown">
              {formatDate(user.updatedAt)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
