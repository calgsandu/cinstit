"use client";

import { useMemo, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, User, MapPin, ShoppingBag, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { roleLabels, statusLabels, roleBadgeColors, statusColors } from "@/features/users/constants";
import { formatDate } from "@/features/users/utils";
import type { AdminUser } from "@/features/users/types";
import type { AdminOrder } from "@/features/orders/types";
import { orderStatusMap } from "@/features/orders/constants";
import { formatMoney } from "@/features/orders/utils";
import { InfoRow } from "@/components/admin/InfoRow";
import { mockUsers } from "@/features/users/mocks";

type UserDetailsClientProps = {
  user: AdminUser | null;
  orders: AdminOrder[];
};

const SummaryCardLocal = ({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  subtitle: string;
}) => (
  <div className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">{title}</p>
        <p className={cn("text-3xl font-bold text-cinstit-brown", "font-anton")}>{value}</p>
        <p className="text-sm text-cinstit-brown/70">{subtitle}</p>
      </div>
      <div className="text-cinstit-brown/50">{icon}</div>
    </div>
  </div>
);

export function UserDetailsClient({ user, orders }: UserDetailsClientProps) {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const resolvedUser = (() => {
    if (user) return user;
    const rawId = params?.id ? decodeURIComponent(params.id).trim() : "";
    if (!rawId) return null;
    const normalized = rawId.toLowerCase();
    return (
      mockUsers.find((candidate) => candidate.id.toLowerCase() === normalized) ??
      null
    );
  })();

  const userOrders = useMemo(() => {
    if (!resolvedUser) return [];
    return orders
      .filter(
        (order) =>
          order.userId?.toLowerCase() === resolvedUser.id.toLowerCase(),
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((order) => ({
        id: String(order.id),
        number: `EC-${order.id}`,
        total: formatMoney(order.total),
        date: order.createdAt,
        status: order.status,
      }));
  }, [orders, resolvedUser]);

  if (!resolvedUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cinstit-secondary text-cinstit-brown">
        <div className="text-center space-y-3">
          <p className={cn("text-4xl", "font-anton")}>404</p>
          <p className="text-lg font-semibold">Utilizatorul nu exista</p>
          <button
            type="button"
            onClick={() => router.push("/dashboard/utilizatori")}
            className="px-5 py-2 rounded-full border-2 border-cinstit-brown text-cinstit-brown font-semibold"
          >
            Inapoi la lista
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <div className="flex flex-col gap-4 mb-8">
          <button
            type="button"
            onClick={() => router.push("/dashboard/utilizatori")}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Inapoi la utilizatori
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-cinstit-brown/60 uppercase tracking-[0.2em]">
                ID utilizator #{resolvedUser.id}
              </p>
              <h1 className={cn("text-3xl text-cinstit-brown break-all", "font-anton")}>
                {resolvedUser.email}
              </h1>
              <p className="text-cinstit-brown/70 font-medium">
                {resolvedUser.name ?? "-"} • Creat: {formatDate(resolvedUser.createdAt)} • Ultimul login: {formatDate(resolvedUser.lastLogin)}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide border",
                    roleBadgeColors[resolvedUser.role],
                  )}
                >
                  {roleLabels[resolvedUser.role]}
                </span>
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide border",
                    statusColors[resolvedUser.status],
                  )}
                >
                  {statusLabels[resolvedUser.status]}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryCardLocal
              icon={<User className="w-5 h-5" />}
              title="Status"
              value={statusLabels[resolvedUser.status]}
              subtitle={roleLabels[resolvedUser.role]}
            />
            <SummaryCardLocal
              icon={<ShoppingBag className="w-5 h-5" />}
              title="Comenzi"
              value={String(userOrders.length)}
              subtitle="Comenzi totale"
            />
            <SummaryCardLocal
              icon={<MapPin className="w-5 h-5" />}
              title="Adrese"
              value={String(resolvedUser.addresses.length)}
              subtitle="Adrese salvate"
            />
            <SummaryCardLocal
              icon={<Star className="w-5 h-5" />}
              title="Wishlist"
              value={String(resolvedUser.wishlist.length)}
              subtitle="Produse salvate"
            />
          </div>

          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>Detalii</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <InfoRow label="Email" value={resolvedUser.email} />
              <InfoRow label="Nume" value={resolvedUser.name ?? "-"} />
              <InfoRow label="Rol" value={roleLabels[resolvedUser.role]} />
              <InfoRow label="Status" value={statusLabels[resolvedUser.status]} />
              <InfoRow label="Creat" value={formatDate(resolvedUser.createdAt)} />
              <InfoRow label="Ultim login" value={formatDate(resolvedUser.lastLogin)} />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>Comenzi</h3>
            <div className="space-y-2">
              {userOrders.length === 0 && (
                <p className="text-sm text-cinstit-brown/60">Nu exista comenzi</p>
              )}
              {userOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between text-sm text-cinstit-brown">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{order.number}</span>
                    <span className={cn("text-xs px-2 py-0.5 rounded-full", orderStatusMap[order.status].color)}>
                      {orderStatusMap[order.status].label}
                    </span>
                  </div>
                  <span className="text-cinstit-brown/60">{order.total}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminPanel>
    </AdminGrid>
  );
}
