"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Truck,
  Receipt,
  Package,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import {
  deliveryStatusMap,
  orderStatusMap,
} from "@/features/orders";
import { formatDateTime, formatMoney } from "@/features/orders";
import type {
  AdminOrder,
  DeliveryStatus,
  OrderStatus,
} from "@/features/orders";
import { InfoRow } from "@/components/admin/InfoRow";
import { SummaryCard } from "@/components/admin/SummaryCard";
import {
  adminGhostButtonClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import {
  refundOrderPaymentAction,
  updateOrderDeliveryAction,
  updateOrderStatusAction,
} from "@/features/admin-orders/actions";
import {
  AdminValidationError,
  getAdminFieldError,
  validateAdminInput,
} from "@/lib/admin/validation";
import {
  ORDER_DELIVERY_TEXT_MAX_LENGTH,
  ORDER_PHONE_MAX_LENGTH,
  ORDER_TRACKING_MAX_LENGTH,
  refundFieldLabelMap,
  refundOrderPaymentSchema,
  updateOrderDeliverySchema,
} from "@/features/admin-orders/validation";
import { showAdminErrorToast } from "@/lib/admin/toast";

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
  const [refundPending, setRefundPending] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundAmountDraft, setRefundAmountDraft] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [deliveryFieldErrors, setDeliveryFieldErrors] = useState<
    Record<string, string[]>
  >({});
  const [refundFieldErrors, setRefundFieldErrors] = useState<
    Record<string, string[]>
  >({});

  useEffect(() => {
    setCurrentOrder(order);
    setStatusDraft(order?.status ?? "in_asteptare");
    setDeliveryDraft(order ? buildDeliveryState(order) : null);
    setShowStatusForm(false);
    setShowDeliveryForm(false);
    setShowRefundForm(false);
    setRefundAmountDraft("");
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
      <AdminGrid>
        <AdminPanel className="p-6 md:p-8">
          <div className="flex min-h-[420px] items-center justify-center text-cinstit-brown">
            <div className="space-y-3 text-center">
              <p className={cn("text-4xl", "font-anton")}>404</p>
              <p className="text-lg font-semibold">Comanda nu exista</p>
              <button
                type="button"
                onClick={() => router.push("/dashboard/comenzi")}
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

  const statusMeta = orderStatusMap[resolvedOrder.status];
  const customerName = resolvedOrder.customerName
    || (resolvedOrder.esteGuest ? "Guest" : null)
    || resolvedOrder.userId
    || "-";
  const customerEmail = resolvedOrder.customerEmail
    || (resolvedOrder.esteGuest ? resolvedOrder.emailVizitator : null)
    || null;
  const latestPayment = resolvedOrder.plati[0] ?? null;
  const refundEligible = Boolean(
    latestPayment &&
      latestPayment.provider === "maib" &&
      latestPayment.providerPayId &&
      (latestPayment.status === "reusita" || latestPayment.status === "partial_rambursata"),
  );
  const deliveryMethodError = getAdminFieldError(deliveryFieldErrors, "metoda");
  const deliveryCourierError = getAdminFieldError(deliveryFieldErrors, "curier");
  const deliveryPhoneError = getAdminFieldError(deliveryFieldErrors, "telefon");
  const deliveryTrackingError = getAdminFieldError(
    deliveryFieldErrors,
    "trackingCode",
  );
  const deliveryCostError = getAdminFieldError(deliveryFieldErrors, "cost");
  const refundAmountError = getAdminFieldError(refundFieldErrors, "amount");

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

    try {
      const validated = validateAdminInput(
        updateOrderDeliverySchema,
        {
          orderId: resolvedOrder.id,
          status: deliveryDraft.status,
          metoda: deliveryDraft.metoda,
          curier: deliveryDraft.curier,
          telefon: deliveryDraft.telefon,
          trackingCode: deliveryDraft.trackingCode,
          cost: deliveryDraft.cost,
        },
        {
          summary: "Verifica datele de livrare:",
          fieldMap: {
            orderId: "Comanda",
            metoda: "Livrare > Metoda",
            curier: "Livrare > Curier",
            telefon: "Livrare > Telefon",
            trackingCode: "Livrare > Tracking",
            cost: "Livrare > Cost",
            status: "Livrare > Status",
          },
        },
      );
      setDeliveryFieldErrors({});
      setDeliveryPending(true);
      setFeedback(null);
      const result = await updateOrderDeliveryAction({
        ...validated,
      });
      setCurrentOrder(result.order);
      setShowDeliveryForm(false);
      setFeedback({
        type: "success",
        message: "Datele de livrare au fost salvate.",
      });
      router.refresh();
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setDeliveryFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Nu am putut salva datele de livrare.");
        return;
      }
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

  const handleRefundSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!latestPayment) return;

    try {
      const validated = validateAdminInput(
        refundOrderPaymentSchema,
        {
          orderId: resolvedOrder.id,
          amount: refundAmountDraft,
        },
        {
          summary: "Verifica datele refund-ului:",
          fieldMap: refundFieldLabelMap,
        },
      );
      setRefundFieldErrors({});
      setRefundPending(true);
      setFeedback(null);
      const result = await refundOrderPaymentAction(validated);
      setCurrentOrder(result.order);
      setShowRefundForm(false);
      setRefundAmountDraft("");
      setFeedback({
        type: "success",
        message: result.message,
      });
      router.refresh();
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setRefundFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Refund-ul nu a putut fi procesat.");
        return;
      }
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Refund-ul nu a putut fi procesat.",
      });
    } finally {
      setRefundPending(false);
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
            <ArrowLeft className="w-4 h-4" /> Înapoi la comenzi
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
                {formatDateTime(resolvedOrder.createdAt)} • {customerName}
                {customerEmail ? ` • ${customerEmail}` : ""}
                {" "}• {resolvedOrder.telefon ?? "-"}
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
                disabled={statusPending || deliveryPending || refundPending}
                className={cn(
                  adminSecondaryButtonClass,
                  (statusPending || deliveryPending || refundPending) &&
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
                  setDeliveryFieldErrors({});
                  setFeedback(null);
                }}
                disabled={statusPending || deliveryPending || refundPending}
                className={cn(
                  adminPrimaryButtonClass,
                  "font-anton",
                  (statusPending || deliveryPending || refundPending) &&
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
              <AdminDropdown
                value={statusDraft}
                onChange={(value) => setStatusDraft(value as OrderStatus)}
                disabled={statusPending}
                options={orderStatusOptions.map(([key, meta]) => ({
                  value: key,
                  label: meta.label,
                }))}
                buttonClassName="bg-white px-3 py-2 border border-cinstit-brown/20"
              />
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
                <AdminDropdown
                  value={deliveryDraft.status}
                  onChange={(value) =>
                    setDeliveryDraft((current) =>
                      current
                        ? {
                            ...current,
                            status: value as DeliveryStatus,
                          }
                        : current,
                    )
                  }
                  disabled={deliveryPending}
                  options={deliveryStatusOptions.map(([key, meta]) => ({
                    value: key,
                    label: meta.label,
                  }))}
                  buttonClassName="bg-white px-3 py-2 border border-cinstit-brown/20"
                />

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-method-input">
                  Metoda
                </label>
                <input
                  id="delivery-method-input"
                  value={deliveryDraft.metoda}
                  onChange={(event) => {
                    setDeliveryFieldErrors((prev) => ({ ...prev, metoda: [] }));
                    setDeliveryDraft((current) =>
                      current ? { ...current, metoda: event.target.value } : current,
                    );
                  }}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-cinstit-brown bg-white",
                    deliveryMethodError
                      ? "border-red-400"
                      : "border-cinstit-brown/20",
                  )}
                  placeholder="Courier / Pickup"
                  disabled={deliveryPending}
                />
                {deliveryMethodError ? (
                  <p className="-mt-2 text-xs text-red-600">{deliveryMethodError}</p>
                ) : (
                  <p className="-mt-2 text-xs text-cinstit-brown/60">
                    {deliveryDraft.metoda.length}/{ORDER_DELIVERY_TEXT_MAX_LENGTH}
                  </p>
                )}

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-courier-input">
                  Curier
                </label>
                <input
                  id="delivery-courier-input"
                  value={deliveryDraft.curier}
                  onChange={(event) => {
                    setDeliveryFieldErrors((prev) => ({ ...prev, curier: [] }));
                    setDeliveryDraft((current) =>
                      current ? { ...current, curier: event.target.value } : current,
                    );
                  }}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-cinstit-brown bg-white",
                    deliveryCourierError
                      ? "border-red-400"
                      : "border-cinstit-brown/20",
                  )}
                  placeholder="Nume curier"
                  disabled={deliveryPending}
                />
                {deliveryCourierError ? (
                  <p className="-mt-2 text-xs text-red-600">{deliveryCourierError}</p>
                ) : (
                  <p className="-mt-2 text-xs text-cinstit-brown/60">
                    {deliveryDraft.curier.length}/{ORDER_DELIVERY_TEXT_MAX_LENGTH}
                  </p>
                )}

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-phone-input">
                  Telefon
                </label>
                <input
                  id="delivery-phone-input"
                  value={deliveryDraft.telefon}
                  onChange={(event) => {
                    setDeliveryFieldErrors((prev) => ({ ...prev, telefon: [] }));
                    setDeliveryDraft((current) =>
                      current ? { ...current, telefon: event.target.value } : current,
                    );
                  }}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-cinstit-brown bg-white",
                    deliveryPhoneError
                      ? "border-red-400"
                      : "border-cinstit-brown/20",
                  )}
                  placeholder="Telefon livrare"
                  disabled={deliveryPending}
                />
                {deliveryPhoneError ? (
                  <p className="-mt-2 text-xs text-red-600">{deliveryPhoneError}</p>
                ) : (
                  <p className="-mt-2 text-xs text-cinstit-brown/60">
                    {deliveryDraft.telefon.length}/{ORDER_PHONE_MAX_LENGTH}
                  </p>
                )}

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-tracking-input">
                  Tracking
                </label>
                <input
                  id="delivery-tracking-input"
                  value={deliveryDraft.trackingCode}
                  onChange={(event) => {
                    setDeliveryFieldErrors((prev) => ({
                      ...prev,
                      trackingCode: [],
                    }));
                    setDeliveryDraft((current) =>
                      current
                        ? { ...current, trackingCode: event.target.value }
                        : current,
                    );
                  }}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-cinstit-brown bg-white",
                    deliveryTrackingError
                      ? "border-red-400"
                      : "border-cinstit-brown/20",
                  )}
                  placeholder="Cod tracking"
                  disabled={deliveryPending}
                />
                {deliveryTrackingError ? (
                  <p className="-mt-2 text-xs text-red-600">{deliveryTrackingError}</p>
                ) : (
                  <p className="-mt-2 text-xs text-cinstit-brown/60">
                    {deliveryDraft.trackingCode.length}/{ORDER_TRACKING_MAX_LENGTH}
                  </p>
                )}

                <label className="text-sm font-semibold text-cinstit-brown" htmlFor="delivery-cost-input">
                  Cost
                </label>
                <input
                  id="delivery-cost-input"
                  value={deliveryDraft.cost}
                  onChange={(event) => {
                    setDeliveryFieldErrors((prev) => ({ ...prev, cost: [] }));
                    setDeliveryDraft((current) =>
                      current ? { ...current, cost: event.target.value } : current,
                    );
                  }}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-cinstit-brown bg-white",
                    deliveryCostError ? "border-red-400" : "border-cinstit-brown/20",
                  )}
                  placeholder="0.00"
                  inputMode="decimal"
                  disabled={deliveryPending}
                />
                {deliveryCostError ? (
                  <p className="-mt-2 text-xs text-red-600">{deliveryCostError}</p>
                ) : null}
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
          </div>

          {/* Delivery / customer info card */}
          <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 md:p-6">
            <h3 className={cn("text-lg text-cinstit-brown mb-4", "font-anton")}>
              Date livrare
            </h3>
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Destinatar</p>
                <p className="font-semibold text-cinstit-brown">{customerName}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Email</p>
                <p className="font-semibold text-cinstit-brown break-all">{customerEmail ?? resolvedOrder.emailVizitator ?? "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Telefon</p>
                <p className="font-semibold text-cinstit-brown">{resolvedOrder.telefon ?? "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Localitate</p>
                <p className="font-semibold text-cinstit-brown">{resolvedOrder.adresa?.oras ?? "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Stradă</p>
                <p className="font-semibold text-cinstit-brown">{resolvedOrder.adresa?.strada ?? "-"}</p>
              </div>
              {resolvedOrder.adresa?.regiune ? (
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Regiune</p>
                  <p className="font-semibold text-cinstit-brown">{resolvedOrder.adresa.regiune}</p>
                </div>
              ) : null}
              {resolvedOrder.adresa?.codPostal ? (
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Cod poștal</p>
                  <p className="font-semibold text-cinstit-brown">{resolvedOrder.adresa.codPostal}</p>
                </div>
              ) : null}
              {resolvedOrder.adresa?.tara ? (
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Țară</p>
                  <p className="font-semibold text-cinstit-brown">{resolvedOrder.adresa.tara}</p>
                </div>
              ) : null}
              {!resolvedOrder.esteGuest && resolvedOrder.userId ? (
                <div className="sm:col-span-2">
                  <p className="text-xs uppercase tracking-wider text-cinstit-brown/50 mb-0.5">Cont</p>
                  <Link
                    href={`/dashboard/utilizatori/${encodeURIComponent(resolvedOrder.userId)}`}
                    className="text-sm font-semibold text-cinstit-brown underline underline-offset-2 hover:opacity-70"
                  >
                    Vezi profil utilizator
                  </Link>
                </div>
              ) : null}
            </div>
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
                                  src={getCloudinaryPresetImageUrl(item.varianta.imagine, "adminThumb")}
                                  alt={item.numeProdusSnapshot}
                                  width={64}
                                  height={64}
                                  unoptimized={
                                    getCloudinaryPresetImageUrl(item.varianta.imagine, "adminThumb") !== item.varianta.imagine
                                  }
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
                                  src={getCloudinaryPresetImageUrl(item.varianta.imagine, "adminThumb")}
                                  alt={item.numeProdusSnapshot}
                                  width={64}
                                  height={64}
                                  unoptimized={
                                    getCloudinaryPresetImageUrl(item.varianta.imagine, "adminThumb") !== item.varianta.imagine
                                  }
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
                  <InfoRow label="Pay ID MAIB" value={latestPayment.providerPayId ?? "-"} />
                  <InfoRow
                    label="Valoare"
                    value={formatMoney(latestPayment.valoare)}
                  />
                  <InfoRow
                    label="Data"
                    value={formatDateTime(latestPayment.createdAt)}
                  />
                  {latestPayment.refundAmount ? (
                    <InfoRow
                      label="Refund"
                      value={formatMoney(latestPayment.refundAmount)}
                    />
                  ) : null}
                  {latestPayment.refundedAt ? (
                    <InfoRow
                      label="Refund la"
                      value={formatDateTime(latestPayment.refundedAt)}
                    />
                  ) : null}

                  {refundEligible ? (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowRefundForm((current) => !current);
                          setRefundAmountDraft("");
                          setRefundFieldErrors({});
                          setFeedback(null);
                        }}
                        disabled={refundPending || statusPending || deliveryPending}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 transition hover:bg-red-100",
                          (refundPending || statusPending || deliveryPending) &&
                            "cursor-not-allowed opacity-60",
                        )}
                      >
                        <Undo2 className="h-4 w-4" />
                        <span>Initiaza refund MAIB</span>
                      </button>
                    </div>
                  ) : null}

                  {showRefundForm && refundEligible ? (
                    <form
                      onSubmit={handleRefundSubmit}
                      className="rounded-2xl border border-cinstit-brown/10 bg-cinstit-secondary/40 p-4"
                    >
                      <label
                        htmlFor="refund-amount"
                        className="block text-sm font-semibold text-cinstit-brown"
                      >
                        Suma refund
                      </label>
                      <p className="mt-1 text-xs leading-5 text-cinstit-brown/70">
                        Lasa gol pentru refund integral. MAIB permite o singura rambursare
                        per plata.
                      </p>
                      <input
                        id="refund-amount"
                        type="text"
                        inputMode="decimal"
                        value={refundAmountDraft}
                        onChange={(event) => {
                          setRefundFieldErrors((prev) => ({ ...prev, amount: [] }));
                          setRefundAmountDraft(event.target.value);
                        }}
                        placeholder={latestPayment.valoare ?? "0.00"}
                        disabled={refundPending}
                        className={cn(
                          "mt-3 w-full rounded-xl border bg-white px-4 py-3 text-cinstit-brown outline-none transition",
                          refundAmountError
                            ? "border-red-400 focus:border-red-500"
                            : "border-cinstit-brown/20 focus:border-cinstit-brown",
                        )}
                      />
                      {refundAmountError ? (
                        <p className="mt-2 text-xs text-red-600">{refundAmountError}</p>
                      ) : null}
                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={refundPending}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-800",
                            refundPending && "cursor-not-allowed opacity-60",
                          )}
                        >
                          <Undo2 className="h-4 w-4" />
                          <span>{refundPending ? "Se proceseaza..." : "Confirma refund"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowRefundForm(false);
                            setRefundAmountDraft("");
                            setRefundFieldErrors({});
                          }}
                          disabled={refundPending}
                          className="inline-flex items-center rounded-full border border-cinstit-brown/20 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-highlight"
                        >
                          Renunta
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {!refundEligible &&
                  (latestPayment.status === "rambursata" ||
                    latestPayment.status === "partial_rambursata") ? (
                    <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                      Plata a fost deja rambursata si nu mai poate fi refundata din nou.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-cinstit-brown/60">
                  Nu exista plati înregistrate.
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
