"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  MapPin,
  ShoppingBag,
  Star,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import {
  banColors,
  banLabels,
  roleLabels,
  roleBadgeColors,
} from "@/features/admin-users/constants";
import { formatDate } from "@/features/admin-users/utils";
import type { AdminUser } from "@/features/admin-users/types";
import type { AdminOrder } from "@/features/orders";
import { orderStatusMap } from "@/features/orders";
import { formatMoney } from "@/features/orders";
import { InfoRow } from "@/components/admin/InfoRow";
import { SummaryCard } from "@/components/admin/SummaryCard";
import { adminGhostButtonClass } from "@/components/admin/admin-ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { toggleUserBanAction } from "@/features/admin-users/actions";
import { toast } from "react-toastify";

type UserDetailsClientProps = {
  user: AdminUser | null;
  orders: AdminOrder[];
};

export function UserDetailsClient({ user, orders }: UserDetailsClientProps) {
  const router = useRouter();
  const [pendingBan, setPendingBan] = useState(false);
  const [localBanned, setLocalBanned] = useState(user?.banned ?? false);
  const [confirmBanOpen, setConfirmBanOpen] = useState(false);

  const resolvedUser = user;
  const currentBanned = resolvedUser ? localBanned : false;

  useEffect(() => {
    setLocalBanned(user?.banned ?? false);
  }, [user?.id, user?.banned]);

  const userOrders = useMemo(() => {
    if (!resolvedUser) return [];
    return orders
      .filter(
        (order) =>
          order.userId?.toLowerCase() === resolvedUser.id.toLowerCase(),
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .map((order) => ({
        id: String(order.id),
        number: `EC-${order.id}`,
        total: formatMoney(order.total),
        date: order.createdAt,
        status: order.status,
        previewImage: order.items[0]?.varianta?.imagine ?? null,
        previewName: order.items[0]?.numeProdusSnapshot ?? "Comanda",
      }));
  }, [orders, resolvedUser]);

  const addresses = resolvedUser?.addresses ?? [];
  const wishlist = resolvedUser?.wishlist ?? [];
  const cart = resolvedUser?.cart ?? [];

  const resolveVariantImage = (variantId?: string, fallback?: string) => {
    return fallback ?? null;
  };

  const resolveVariantName = (variantId?: string, fallback?: string) => {
    return fallback ?? "-";
  };

  const handleToggleBan = async () => {
    if (!resolvedUser) return;
    const next = !currentBanned;
    setPendingBan(true);
    try {
      await toast.promise(
        toggleUserBanAction({
          userId: resolvedUser.id,
          banned: next,
        }),
        {
          pending: next
            ? "Se blocheaza utilizatorul..."
            : "Se deblocheaza utilizatorul...",
          success: next
            ? "Utilizatorul a fost blocat."
            : "Utilizatorul a fost deblocat.",
          error: {
            render({ data }) {
              return data instanceof Error
                ? data.message
                : "Nu am putut actualiza statusul utilizatorului.";
            },
          },
        },
      );
      setLocalBanned(next);
      router.refresh();
    } catch {
      // Error feedback is already handled by toast.promise.
    } finally {
      setPendingBan(false);
    }
  };

  if (!resolvedUser) {
    return (
      <AdminGrid>
        <AdminPanel className="p-6 md:p-8">
          <div className="flex min-h-[420px] items-center justify-center text-cinstit-brown">
            <div className="space-y-3 text-center">
              <p className={cn("text-4xl", "font-anton")}>404</p>
              <p className="text-lg font-semibold">Utilizatorul nu exista</p>
              <button
                type="button"
                onClick={() => router.push("/dashboard/utilizatori")}
                className={adminGhostButtonClass}
              >
                Înapoi la lista
              </button>
            </div>
          </div>
        </AdminPanel>
      </AdminGrid>
    );
  }

  return (
    <AdminGrid>
      <AdminPanel
        className={cn(
          "p-4 md:p-8 overflow-hidden transition-opacity",
          currentBanned && "opacity-80 grayscale-[0.35]",
        )}
      >
        <div className="flex flex-col gap-4 mb-8">
          <button
            type="button"
            onClick={() => router.push("/dashboard/utilizatori")}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Înapoi la utilizatori
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-cinstit-brown/60 uppercase tracking-[0.2em]">
                ID utilizator #{resolvedUser.id}
              </p>
              <h1
                className={cn(
                  "text-3xl text-cinstit-brown break-all",
                  "font-anton",
                )}
              >
                {resolvedUser.email}
              </h1>
              <p className="text-cinstit-brown/70 font-medium">
                {resolvedUser.name ?? "-"} • Creat:{" "}
                {formatDate(resolvedUser.createdAt)} • Actualizat:{" "}
                {formatDate(resolvedUser.updatedAt)}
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
                    banColors[String(currentBanned) as "true" | "false"],
                  )}
                >
                  {banLabels[String(currentBanned) as "true" | "false"]}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setConfirmBanOpen(true)}
                disabled={pendingBan}
                  className={cn(
                  "px-5 py-3 rounded-full border-2 font-semibold flex items-center gap-2 transition-colors",
                  currentBanned
                    ? "border-green-600 text-green-700 hover:bg-green-50"
                    : "border-red-600 text-red-600 hover:bg-red-50",
                  pendingBan && "opacity-60 cursor-not-allowed",
                )}
              >
                {currentBanned ? "Deblocheaza user" : "Blocheaza user"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryCard
              icon={<User className="w-5 h-5" />}
              title="Rol"
              value={roleLabels[resolvedUser.role]}
              subtitle={
                resolvedUser.emailVerified
                  ? "Email verificat"
                  : "Email neverificat"
              }
            />
            <SummaryCard
              icon={<ShoppingBag className="w-5 h-5" />}
              title="Comenzi"
              value={String(userOrders.length)}
              subtitle="Comenzi totale"
            />
            <SummaryCard
              icon={<Star className="w-5 h-5" />}
              title="Status"
              value={banLabels[String(currentBanned) as "true" | "false"]}
              subtitle={
                currentBanned ? "Acces restrictionat" : "Acces activ"
              }
            />
            <SummaryCard
              icon={<MapPin className="w-5 h-5" />}
              title="Adrese"
              value={String(addresses.length)}
              subtitle="Adrese salvate"
            />
          </div>

          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>
              Detalii
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <InfoRow label="User ID" value={resolvedUser.id} />
              <InfoRow label="Email" value={resolvedUser.email} />
              <InfoRow label="Nume" value={resolvedUser.name ?? "-"} />
              <InfoRow label="Rol" value={roleLabels[resolvedUser.role]} />
              <InfoRow
                label="Status"
                value={
                  banLabels[String(currentBanned) as "true" | "false"]
                }
              />
              <InfoRow
                label="Email verificat"
                value={resolvedUser.emailVerified ? "Da" : "Nu"}
              />
              <InfoRow
                label="Creat"
                value={formatDate(resolvedUser.createdAt)}
              />
              <InfoRow
                label="Actualizat"
                value={formatDate(resolvedUser.updatedAt)}
              />
              <InfoRow
                label="Ultim login"
                value={formatDate(resolvedUser.lastLogin)}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
              <h3
                className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}
              >
                Favorite
              </h3>
              <div className="space-y-3">
                {wishlist.length === 0 && (
                  <p className="text-sm text-cinstit-brown/60">Lista goala</p>
                )}
                {wishlist.map((item) => {
                  const image = resolveVariantImage(
                    item.variantId,
                    item.thumbnail,
                  );
                  const name = resolveVariantName(item.variantId, item.name);
                  const href = item.variantId
                    ? `/dashboard/produse/variante/${item.variantId}`
                    : "#";
                  return (
                    <Link
                      key={item.id}
                      href={href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border border-cinstit-brown/10 p-3 hover:border-cinstit-brown/30 transition-colors",
                        !item.variantId && "pointer-events-none opacity-60",
                      )}
                    >
                      <div className="relative h-14 w-14 rounded-lg bg-cinstit-secondary overflow-hidden">
                        {image ? (
                          <Image
                            src={getCloudinaryPresetImageUrl(image, "adminThumb")}
                            alt={name}
                            fill
                            sizes="56px"
                            className="object-cover"
                            unoptimized={
                              getCloudinaryPresetImageUrl(image, "adminThumb") !== image
                            }
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-xs text-cinstit-brown/60">
                            Img
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-cinstit-brown truncate">
                          {name}
                        </p>
                        <p className="text-xs text-cinstit-brown/60">
                          Favorite
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
              <h3
                className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}
              >
                Cos
              </h3>
              <div className="space-y-3">
                {cart.length === 0 && (
                  <p className="text-sm text-cinstit-brown/60">Cos gol</p>
                )}
                {cart.map((item) => {
                  const image = resolveVariantImage(item.variantId);
                  const name = resolveVariantName(item.variantId, item.name);
                  const href = item.variantId
                    ? `/dashboard/produse/variante/${item.variantId}`
                    : "#";
                  return (
                    <Link
                      key={item.id}
                      href={href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border border-cinstit-brown/10 p-3 hover:border-cinstit-brown/30 transition-colors",
                        !item.variantId && "pointer-events-none opacity-60",
                      )}
                    >
                      <div className="relative h-14 w-14 rounded-lg bg-cinstit-secondary overflow-hidden">
                        {image ? (
                          <Image
                            src={getCloudinaryPresetImageUrl(image, "adminThumb")}
                            alt={name}
                            fill
                            sizes="56px"
                            className="object-cover"
                            unoptimized={
                              getCloudinaryPresetImageUrl(image, "adminThumb") !== image
                            }
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-xs text-cinstit-brown/60">
                            Img
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-cinstit-brown truncate">
                          {name}
                        </p>
                        <p className="text-xs text-cinstit-brown/60">
                          {item.qty} x {item.price}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>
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
                  {address.label}: {address.addressLine}, {address.city}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>
              Comenzi
            </h3>
            <div className="space-y-3">
              {userOrders.length === 0 && (
                <p className="text-sm text-cinstit-brown/60">
                  Nu exista comenzi
                </p>
              )}
              {userOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/dashboard/comenzi/${order.id}`}
                  className="flex items-center gap-3 rounded-xl border border-cinstit-brown/10 p-3 hover:border-cinstit-brown/30 transition-colors"
                >
                  <div className="relative h-14 w-14 rounded-lg bg-cinstit-secondary overflow-hidden">
                    {order.previewImage ? (
                      <Image
                        src={getCloudinaryPresetImageUrl(order.previewImage, "adminThumb")}
                        alt={order.previewName}
                        fill
                        sizes="56px"
                        className="object-cover"
                        unoptimized={
                          getCloudinaryPresetImageUrl(order.previewImage, "adminThumb") !== order.previewImage
                        }
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-cinstit-brown/60">
                        Img
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-cinstit-brown truncate">
                      {order.number}
                    </p>
                    <p className="text-xs text-cinstit-brown/60">
                      {formatDate(order.date)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-full",
                        orderStatusMap[order.status].color,
                      )}
                    >
                      {orderStatusMap[order.status].label}
                    </span>
                    <span className="text-sm text-cinstit-brown/70">
                      {order.total}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
        <ConfirmDialog
          open={confirmBanOpen}
          title={currentBanned ? "Deblochezi utilizatorul?" : "Blochezi utilizatorul?"}
          description={
            currentBanned
              ? "Utilizatorul va putea accesa din nou contul."
              : "Utilizatorul nu va mai putea folosi contul pana la deblocare."
          }
          confirmLabel={currentBanned ? "Deblocheaza" : "Blocheaza"}
          tone={currentBanned ? "default" : "danger"}
          pending={pendingBan}
          onClose={() => {
            if (pendingBan) return;
            setConfirmBanOpen(false);
          }}
          onConfirm={async () => {
            await handleToggleBan();
            setConfirmBanOpen(false);
          }}
        />
      </AdminPanel>
    </AdminGrid>
  );
}
