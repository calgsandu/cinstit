"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Truck, Receipt, MapPin, Package, User } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import {
  deliveryStatusMap,
  orderStatusMap,
} from "@/components/admin/orders/constants";
import { formatDateTime, formatMoney } from "@/components/admin/orders/utils";
import type {
  AdminOrder,
  DeliveryStatus,
  OrderStatus,
} from "@/components/admin/orders/types";
import { InfoRow } from "@/components/admin/InfoRow";
import { SummaryCard } from "@/components/admin/SummaryCard";
import {
  updateOrderDeliveryAction,
  updateOrderStatusAction,
} from "@/app/(admin)/dashboard/comenzi/actions";

type OrderDetailsClientProps = {
  order: AdminOrder | null;
};

type Feedback = {
  type: "success" | "error";
  message: string;
} | null;

type DeliveryFormState = {
  status: DeliveryStatus;
  metoda: string;
  curier: string;
  telefon: string;
  trackingCode: string;
  cost: string;
};

const buildDeliveryState = (source: AdminOrder): DeliveryFormState => ({
  status: source.livrare?.status ?? "pregatire",
  metoda: source.livrare?.metoda ?? "",
  curier: source.livrare?.curier ?? "",
  telefon: source.livrare?.telefon ?? "",
  trackingCode: source.livrare?.trackingCode ?? "",
  cost: source.livrare?.cost ?? "",
});

const orderStatusOptions = Object.entries(orderStatusMap) as Array<
  [OrderStatus, { label: string; color: string }]
>;

const deliveryStatusOptions = Object.entries(deliveryStatusMap) as Array<
  [DeliveryStatus, { label: string; color: string }]
>;

export function OrderDetailsClient({ order }: OrderDetailsClientProps) {
  const router = useRouter();
  const [currentOrder, setCurrentOrder] = useState<AdminOrder | null>(order);
  const [showStatusForm, setShowStatusForm] = useState(false);
  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [statusDraft, setStatusDraft] = useState<OrderStatus>(
    order?.status ?? "in_asteptare",
  );
  const [deliveryDraft, setDeliveryDraft] = useState<DeliveryFormState | null>(
    order ? buildDeliveryState(order) : null,
  );
  const [statusPending, setStatusPending] = useState(false);
  const [deliveryPending, setDeliveryPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    setCurrentOrder(order);
    setStatusDraft(order?.status ?? "in_asteptare");
    setDeliveryDraft(order ? buildDeliveryState(order) : null);
    setShowStatusForm(false);
    setShowDeliveryForm(false);
    setFeedback(null);
  }, [order]);

  const resolvedOrder = currentOrder;

  const itemsCount = useMemo(
    () =>
      resolvedOrder?.items.reduce((sum, item) => sum + item.cantitate, 0) ?? 0,
    [resolvedOrder],
  );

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
  const customerName = resolvedOrder.esteGuest
    ? "Guest"
    : (resolvedOrder.userId ?? "-");
  const contact = resolvedOrder.esteGuest
    ? (resolvedOrder.emailVizitator ?? "-")
    : (resolvedOrder.userId ?? "-");
  const latestPayment = resolvedOrder.plati[0] ?? null;

  const handleStatusSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusPending(true);
    setFeedback(null);
    try {
      const result = await updateOrderStatusAction({
        orderId: resolvedOrder.id,
        status: statusDraft,
      });
      setCurrentOrder(result.order);
      setShowStatusForm(false);
      setFeedback({
        type: "success",
        message: "Statusul comenzii a fost actualizat.",
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Nu am putut actualiza statusul comenzii.",
      });
    } finally {
      setStatusPending(false);
    }
  };

  const handleDeliverySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!deliveryDraft) return;

    setDeliveryPending(true);
    setFeedback(null);
    try {
      const result = await updateOrderDeliveryAction({
        orderId: resolvedOrder.id,
        status: deliveryDraft.status,
        metoda: deliveryDraft.metoda,
        curier: deliveryDraft.curier,
        telefon: deliveryDraft.telefon,
        trackingCode: deliveryDraft.trackingCode,
        cost: deliveryDraft.cost,
      });
      setCurrentOrder(result.order);
      setShowDeliveryForm(false);
      setFeedback({
        type: "success",
        message: "Datele de livrare au fost salvate.",
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Nu am putut salva datele de livrare.",
      });
    } finally {
      setDeliveryPending(false);
    }
  };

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
                • {resolvedOrder.esteGuest ? "Guest" : "User"}: {" "}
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
                onClick={() => {
                  setStatusDraft(resolvedOrder.status);
                  setShowStatusForm((current) => !current);
                  setShowDeliveryForm(false);
                  setFeedback(null);
                }}
                disabled={statusPending || deliveryPending}
                className={cn(
                  "px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2",
                  (statusPending || deliveryPending) &&
                    "opacity-60 cursor-not-allowed",
                )}
              >
                <Receipt className="w-4 h-4" /> Schimba status
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeliveryDraft(buildDeliveryState(resolvedOrder));
                  setShowDeliveryForm((current) => !current);
                  setShowStatusForm(false);
                  setFeedback(null);
                }}
                disabled={statusPending || deliveryPending}
                className={cn(
                  "px-5 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-bold flex items-center gap-2",
                  "font-anton",
                  (statusPending || deliveryPending) &&
                    "opacity-60 cursor-not-allowed",
                )}
              >
                <Truck className="w-4 h-4" /> Livrare
              </button>
            </div>
          </div>

          {feedback ? (
            <div
              className={cn(
                "rounded-xl px-4 py-3 text-sm font-medium border",
                feedback.type === "success"
                  ? "bg-green-50 border-green-200 text-green-800"
                  : "bg-red-50 border-red-200 text-red-800",
              )}
              role="status"
              aria-live="polite"
            >
              {feedback.message}
            </div>
          ) : null}

          {showStatusForm ? (
            <form
              onSubmit={handleStatusSubmit}
              className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-5 flex flex-col gap-4"
            >
              <label className="text-sm font-semibold text-cinstit-brown" htmlFor="order-status-select">
                Status comanda
              </label>
              <select
                id="order-status-select"
                value={statusDraft}
                onChange={(event) => setStatusDraft(event.target.value as OrderStatus)}
                className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                disabled={statusPending}
              >
                {orderStatusOptions.map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={statusPending}
                  className={cn(
                    "px-5 py-2 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold",
                    statusPending && "opacity-60 cursor-not-allowed",
                  )}
                >
                  {statusPending ? "Se salveaza..." : "Salveaza status"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowStatusForm(false)}
                  disabled={statusPending}
                  className="px-5 py-2 rounded-full border border-cinstit-brown/30 text-cinstit-brown font-semibold"
                >
                  Renunta
                </button>
              </div>
            </form>
          ) : null}

          {showDeliveryForm && deliveryDraft ? (
            <form
              onSubmit={handleDeliverySubmit}
              className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-5 grid gap-4"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-status-select">
                  Status livrare
                </label>
                <select
                  id="delivery-status-select"
                  value={deliveryDraft.status}
                  onChange={(event) =>
                    setDeliveryDraft((current) =>
                      current
                        ? {
                            ...current,
                            status: event.target.value as DeliveryStatus,
                          }
                        : current,
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                  disabled={deliveryPending}
                >
                  {deliveryStatusOptions.map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </select>

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-method-input">
                  Metoda
                </label>
                <input
                  id="delivery-method-input"
                  value={deliveryDraft.metoda}
                  onChange={(event) =>
                    setDeliveryDraft((current) =>
                      current ? { ...current, metoda: event.target.value } : current,
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                  placeholder="Courier / Pickup"
                  disabled={deliveryPending}
                />

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-courier-input">
                  Curier
                </label>
                <input
                  id="delivery-courier-input"
                  value={deliveryDraft.curier}
                  onChange={(event) =>
                    setDeliveryDraft((current) =>
                      current ? { ...current, curier: event.target.value } : current,
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                  placeholder="Nume curier"
                  disabled={deliveryPending}
                />

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-phone-input">
                  Telefon
                </label>
                <input
                  id="delivery-phone-input"
                  value={deliveryDraft.telefon}
                  onChange={(event) =>
                    setDeliveryDraft((current) =>
                      current ? { ...current, telefon: event.target.value } : current,
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                  placeholder="Telefon livrare"
                  disabled={deliveryPending}
                />

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-tracking-input">
                  Tracking
                </label>
                <input
                  id="delivery-tracking-input"
                  value={deliveryDraft.trackingCode}
                  onChange={(event) =>
                    setDeliveryDraft((current) =>
                      current
                        ? { ...current, trackingCode: event.target.value }
                        : current,
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                  placeholder="Cod tracking"
                  disabled={deliveryPending}
                />

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-cost-input">
                  Cost
                </label>
                <input
                  id="delivery-cost-input"
                  value={deliveryDraft.cost}
                  onChange={(event) =>
                    setDeliveryDraft((current) =>
                      current ? { ...current, cost: event.target.value } : current,
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-cinstit-brown/20 text-cinstit-brown bg-white"
                  placeholder="0.00"
                  inputMode="decimal"
                  disabled={deliveryPending}
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={deliveryPending}
                  className={cn(
                    "px-5 py-2 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold",
                    deliveryPending && "opacity-60 cursor-not-allowed",
                  )}
                >
                  {deliveryPending ? "Se salveaza..." : "Salveaza livrarea"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeliveryForm(false)}
                  disabled={deliveryPending}
                  className="px-5 py-2 rounded-full border border-cinstit-brown/30 text-cinstit-brown font-semibold"
                >
                  Renunta
                </button>
              </div>
            </form>
          ) : null}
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
                    subtitle="Cont inregistrat"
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
