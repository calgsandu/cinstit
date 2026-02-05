"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Truck, Receipt, MapPin, Package, User } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { orderStatusMap } from "@/components/admin/orders/constants";
import { formatDateTime, formatMoney } from "@/components/admin/orders/utils";
import type { AdminOrder } from "@/components/admin/orders/types";
import { InfoRow } from "@/components/admin/InfoRow";
import { SummaryCard } from "@/components/admin/SummaryCard";
import { mockOrders } from "@/components/admin/orders/mocks";
import { mockUsers } from "@/components/admin/users/mocks";

type OrderDetailsClientProps = {
  order: AdminOrder | null;
};

export function OrderDetailsClient({ order }: OrderDetailsClientProps) {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const resolvedOrder = (() => {
    if (order) return order;
    const rawId = params?.id ? decodeURIComponent(params.id).trim() : "";
    if (!rawId) return null;
    const normalizedDigits = rawId.replace(/\D/g, "");
    const numericId = Number(normalizedDigits || rawId);
    const candidates = new Set<string>();
    candidates.add(rawId);
    if (normalizedDigits) candidates.add(normalizedDigits);
    if (!Number.isNaN(numericId)) candidates.add(String(numericId));
    return (
      mockOrders.find((candidate) => candidates.has(String(candidate.id))) ??
      null
    );
  })();

  if (!resolvedOrder) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cinstit-secondary text-cinstit-brown">
        <div className="text-center space-y-3">
          <p className={cn("text-4xl", "font-anton")}>404</p>
          <p className="text-lg font-semibold">Comanda nu exista</p>
          <button
            type="button"
            onClick={() => router.push("/dashboard/comenzi")}
            className="px-5 py-2 rounded-full border-2 border-cinstit-brown text-cinstit-brown font-semibold"
          >
            Inapoi la lista
          </button>
        </div>
      </div>
    );
  }

  const statusMeta = orderStatusMap[resolvedOrder.status];
  const linkedUser = resolvedOrder.userId
    ? mockUsers.find((user) => user.id === resolvedOrder.userId)
    : null;
  const customerName = resolvedOrder.esteGuest
    ? "Guest"
    : (linkedUser?.name ?? "-");
  const contact = resolvedOrder.esteGuest
    ? (resolvedOrder.emailVizitator ?? "-")
    : (linkedUser?.email ?? resolvedOrder.userId ?? "-");
  const itemsCount = resolvedOrder.items.reduce(
    (sum, item) => sum + item.cantitate,
    0,
  );
  const latestPayment = resolvedOrder.plati[0] ?? null;

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <div className="flex flex-col gap-4 mb-8">
          <button
            type="button"
            onClick={() => router.push("/dashboard/comenzi")}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Inapoi la comenzi
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-cinstit-brown/60 uppercase tracking-[0.2em]">
                ID comanda #{resolvedOrder.id}
              </p>
              <h1
                className={cn(
                  "text-3xl text-cinstit-brown word-break-words",
                  "font-anton",
                )}
              >
                {formatMoney(resolvedOrder.total)}
              </h1>
              <p className="text-cinstit-brown/70 font-medium">
                {formatDateTime(resolvedOrder.createdAt)} • Nume: {customerName}{" "}
                • {resolvedOrder.esteGuest ? "Guest" : "User"}:{" "}
                {resolvedOrder.esteGuest ? (
                  contact
                ) : resolvedOrder.userId ? (
                  <Link
                    href={`/dashboard/utilizatori/${encodeURIComponent(resolvedOrder.userId)}`}
                    className="underline decoration-transparent hover:decoration-current transition-colors"
                  >
                    {contact}
                  </Link>
                ) : (
                  "-"
                )}{" "}
                • {resolvedOrder.telefon ?? "-"}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                    statusMeta.color,
                  )}
                >
                  {statusMeta.label}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-cinstit-main text-cinstit-brown">
                  {itemsCount} buc
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => alert("TODO: Schimba status comanda")}
                className="px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2"
              >
                <Receipt className="w-4 h-4" /> Schimba status
              </button>
              <button
                type="button"
                onClick={() => alert("TODO: Genereaza awb / tracking")}
                className={cn(
                  "px-5 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-bold flex items-center gap-2",
                  "font-anton",
                )}
              >
                <Truck className="w-4 h-4" /> Livrare
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryCard
              icon={<Receipt className="w-5 h-5" />}
              title="Total"
              value={formatMoney(resolvedOrder.total)}
              subtitle={`Subtotal: ${formatMoney(resolvedOrder.subtotal)} • Discount: ${formatMoney(resolvedOrder.discount)}`}
            />
            <SummaryCard
              icon={<Package className="w-5 h-5" />}
              title="Produse"
              value={`${itemsCount} buc`}
              subtitle={`Articole: ${resolvedOrder.items.length}`}
            />
            {resolvedOrder.esteGuest || !resolvedOrder.userId ? (
              <SummaryCard
                icon={<User className="w-5 h-5" />}
                title="Client"
                value={customerName}
                subtitle={
                  resolvedOrder.esteGuest
                    ? (resolvedOrder.emailVizitator ?? "-")
                    : "Cont inregistrat"
                }
              />
            ) : (
              <Link
                href={`/dashboard/utilizatori/${encodeURIComponent(resolvedOrder.userId)}`}
                className="block"
              >
                <div className="rounded-2xl border border-cinstit-brown/10 bg-white hover:border-cinstit-brown/30 hover:bg-cinstit-highlight/40 transition-colors">
                  <SummaryCard
                    icon={<User className="w-5 h-5" />}
                    title="Client"
                    value={customerName}
                    subtitle={linkedUser?.email ?? "Cont inregistrat"}
                    className="bg-transparent border-0"
                  />
                </div>
              </Link>
            )}
            <SummaryCard
              icon={<MapPin className="w-5 h-5" />}
              title="Adresa"
              value={resolvedOrder.adresa?.oras ?? "-"}
              subtitle={resolvedOrder.adresa?.strada ?? "-"}
            />
          </div>

          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>
              Produse
            </h3>
            <div className="space-y-4">
              {resolvedOrder.items.map((item) => {
                const variantId = item.varianta?.id;
                const href = variantId
                  ? `/dashboard/produse/variante/${encodeURIComponent(variantId)}`
                  : null;
                return (
                  <div key={item.id}>
                    {href ? (
                      <Link
                        href={href}
                        className={cn(
                          "block w-full border border-cinstit-brown/10 rounded-xl p-4 transition-colors",
                          "hover:border-cinstit-brown/30 hover:bg-cinstit-highlight/40",
                        )}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-16 h-16 rounded-xl bg-cinstit-secondary/60 flex items-center justify-center overflow-hidden">
                              {item.varianta?.imagine ? (
                                <Image
                                  src={item.varianta.imagine}
                                  alt={item.numeProdusSnapshot}
                                  width={64}
                                  height={64}
                                />
                              ) : (
                                <Package className="w-6 h-6 text-cinstit-brown/60" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-cinstit-brown">
                                {item.numeProdusSnapshot}
                              </p>
                              <p className="text-xs text-cinstit-brown/60">
                                SKU: {item.skuProdusSnapshot}
                              </p>
                            </div>
                          </div>
                          <div className="text-sm text-cinstit-brown/70">
                            {item.cantitate} x {formatMoney(item.pretUnitar)}
                          </div>
                        </div>
                      </Link>
                    ) : (
                      <div
                        className={cn(
                          "block w-full border border-cinstit-brown/10 rounded-xl p-4 transition-colors",
                        )}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-16 h-16 rounded-xl bg-cinstit-secondary/60 flex items-center justify-center overflow-hidden">
                              {item.varianta?.imagine ? (
                                <Image
                                  src={item.varianta.imagine}
                                  alt={item.numeProdusSnapshot}
                                  width={64}
                                  height={64}
                                />
                              ) : (
                                <Package className="w-6 h-6 text-cinstit-brown/60" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-cinstit-brown">
                                {item.numeProdusSnapshot}
                              </p>
                              <p className="text-xs text-cinstit-brown/60">
                                SKU: {item.skuProdusSnapshot}
                              </p>
                            </div>
                          </div>
                          <div className="text-sm text-cinstit-brown/70">
                            {item.cantitate} x {formatMoney(item.pretUnitar)}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
              <h3
                className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}
              >
                Plata
              </h3>
              {latestPayment ? (
                <div className="space-y-3">
                  <InfoRow label="Metoda" value={latestPayment.metoda ?? "-"} />
                  <InfoRow label="Status" value={latestPayment.status ?? "-"} />
                  <InfoRow
                    label="Valoare"
                    value={formatMoney(latestPayment.valoare)}
                  />
                  <InfoRow
                    label="Data"
                    value={formatDateTime(latestPayment.createdAt)}
                  />
                </div>
              ) : (
                <p className="text-sm text-cinstit-brown/60">
                  Nu exista plati inregistrate.
                </p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
              <h3
                className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}
              >
                Livrare
              </h3>
              {resolvedOrder.livrare ? (
                <div className="space-y-3">
                  <InfoRow
                    label="Curier"
                    value={resolvedOrder.livrare.curier ?? "-"}
                  />
                  <InfoRow
                    label="Status"
                    value={resolvedOrder.livrare.status ?? "-"}
                  />
                  <InfoRow
                    label="Tracking"
                    value={resolvedOrder.livrare.trackingCode ?? "-"}
                  />
                  <InfoRow
                    label="Cost"
                    value={formatMoney(resolvedOrder.livrare.cost)}
                  />
                </div>
              ) : (
                <p className="text-sm text-cinstit-brown/60">
                  Nu exista livrare asignata.
                </p>
              )}
            </div>
          </div>
        </div>
      </AdminPanel>
    </AdminGrid>
  );
}
