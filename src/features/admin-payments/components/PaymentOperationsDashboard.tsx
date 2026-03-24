import {
  AlertTriangle,
  BellRing,
  Clock3,
  RefreshCcw,
  ShieldAlert,
} from "lucide-react";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { PaymentOperationsActionsClient } from "@/features/admin-payments/components/PaymentOperationsActionsClient";
import {
  adminRaisedSurfaceClass,
  adminSurfaceClass,
} from "@/components/admin/admin-theme";
import type { AdminPaymentOperationsData } from "@/features/admin-payments/server/admin-payment-operations";

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("ro-RO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const summaryCards = (
  data: AdminPaymentOperationsData["summary"],
): Array<{
  label: string;
  value: number;
  tone: string;
}> => [
  {
    label: "Pending active",
    value: data.activePendingCount,
    tone: "border-sky-200 bg-sky-50/90 text-sky-950",
  },
  {
    label: "Pending prea vechi",
    value: data.stalePendingCount,
    tone: "border-amber-200 bg-amber-50/90 text-amber-950",
  },
  {
    label: "Fără callback",
    value: data.pendingWithoutCallbackCount,
    tone: "border-rose-200 bg-rose-50/90 text-rose-950",
  },
  {
    label: "Suspecte 24h",
    value: data.suspectPayments24h,
    tone: "border-violet-200 bg-violet-50/90 text-violet-950",
  },
  {
    label: "Callback invalid 24h",
    value: data.invalidCallbacks24h,
    tone: "border-orange-200 bg-orange-50/90 text-orange-950",
  },
  {
    label: "Incidente callback 24h",
    value: data.callbackIncidents24h,
    tone: "border-red-200 bg-red-50/90 text-red-950",
  },
];

type PaymentOperationsDashboardProps = {
  data: AdminPaymentOperationsData;
};

export function PaymentOperationsDashboard({
  data,
}: PaymentOperationsDashboardProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8">
        <AdminPageHeader
          title="Operațiuni plăți MAIB"
          description="Observability operațional pentru pending, callback-uri respinse, plăți suspecte și reconcilieri."
          actions={<PaymentOperationsActionsClient />}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {summaryCards(data.summary).map((card) => (
            <div
              key={card.label}
              className={`${adminRaisedSurfaceClass} rounded-[1.75rem] p-5 ${card.tone}`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] opacity-75">
                {card.label}
              </p>
              <p className="mt-3 text-4xl font-anton">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section className={`${adminSurfaceClass} p-5`}>
            <div className="flex items-start gap-3">
              <Clock3 className="mt-1 h-5 w-5 text-cinstit-brown/65" />
              <div>
                <h2 className="text-2xl font-semibold text-cinstit-brown">
                  Pending peste prag
                </h2>
                <p className="mt-1 text-sm leading-6 text-cinstit-brown/70">
                  Prag operațional curent: {data.staleThresholdMinutes} minute.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {data.stalePendingPayments.length === 0 ? (
                <p className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  Nu există plăți pending rămase peste pragul operațional.
                </p>
              ) : (
                data.stalePendingPayments.map((payment) => (
                  <div
                    key={payment.paymentId}
                    className={`${adminRaisedSurfaceClass} rounded-[1.25rem] bg-white px-4 py-3`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-cinstit-brown" title={payment.orderPublicId ?? "-"}>
                        {payment.orderPublicId
                          ? `#${payment.orderPublicId.slice(0, 8)}…`
                          : "-"}
                      </p>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.12em] text-amber-950">
                        {payment.ageMinutes} min
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-cinstit-brown/70">
                      <span>{payment.status ?? "-"}</span>
                      <span>·</span>
                      <span>{payment.gatewayStatus ?? "-"}</span>
                      <span>·</span>
                      <span>{formatDateTime(payment.lastCallbackAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="space-y-6">
            <div className={`${adminSurfaceClass} p-5`}>
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-1 h-5 w-5 text-cinstit-brown/65" />
                <div>
                  <h2 className="text-2xl font-semibold text-cinstit-brown">
                    Callback incidents
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-cinstit-brown/70">
                    Payload invalid, IP neautorizat, semnătură invalidă sau plată negăsită.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {data.recentCallbackIncidents.length === 0 ? (
                  <p className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    Nu există incidente recente pe callback în ultimele 24h.
                  </p>
                ) : (
                  data.recentCallbackIncidents.map((incident, index) => (
                    <div
                      key={`${incident.createdAt ?? "incident"}-${index}`}
                      className={`${adminRaisedSurfaceClass} rounded-[1.25rem] bg-white px-4 py-3`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-cinstit-brown">
                          {incident.processingNote ?? "invalid_signature"}
                        </p>
                        <span className="shrink-0 text-xs font-bold uppercase tracking-[0.14em] text-cinstit-brown/60">
                          {formatDateTime(incident.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-cinstit-brown/70">
                        <span>{incident.orderPublicId ? `#${incident.orderPublicId.slice(0, 8)}…` : "-"}</span>
                        <span>·</span>
                        <span>IP: {incident.sourceIp ?? "-"}</span>
                        <span>·</span>
                        <span>Semn: {incident.signatureValid ? "ok" : "invalid"}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className={`${adminSurfaceClass} p-5`}>
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-1 h-5 w-5 text-cinstit-brown/65" />
                <div>
                  <h2 className="text-2xl font-semibold text-cinstit-brown">
                    Plăți suspecte
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-cinstit-brown/70">
                    Cazuri care cer verificare manuală înainte de orice confirmare sau intervenție.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {data.recentSuspectPayments.length === 0 ? (
                  <p className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    Nu există plăți suspecte recente.
                  </p>
                ) : (
                  data.recentSuspectPayments.map((payment) => (
                    <div
                      key={payment.paymentId}
                      className={`${adminRaisedSurfaceClass} rounded-[1.25rem] bg-white px-4 py-3`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-cinstit-brown">
                          {payment.orderPublicId ? `#${payment.orderPublicId.slice(0, 8)}…` : "-"}
                        </p>
                        <span className="shrink-0 text-xs font-bold uppercase tracking-[0.14em] text-cinstit-brown/60">
                          {formatDateTime(payment.eventAt)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-cinstit-brown/70">
                        <span>{payment.status ?? "-"}</span>
                        <span>·</span>
                        <span>{payment.gatewayStatus ?? "-"}</span>
                        {payment.gatewayStatusMessage ? (
                          <>
                            <span>·</span>
                            <span className="truncate">{payment.gatewayStatusMessage}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-[2rem] border border-cinstit-brown/12 bg-cinstit-brown p-5 text-cinstit-secondary">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-secondary/70">
                Runbook rapid
              </p>
              <p className="mt-2 max-w-[62ch] text-sm leading-6 text-cinstit-secondary/88">
                Pentru procedurile complete folosește documentul operațional din repo, rulează
                verificarea de alertă înainte de intervenții manuale și tratează această pagină
                drept panoul principal pentru monitorizarea direct pay MAIB.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-cinstit-secondary/88">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2">
                <BellRing className="h-4 w-4" />
                <span>Alerte și webhook prin server action</span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2">
                <RefreshCcw className="h-4 w-4" />
                <span>Reconcile manual fără expunere de secret</span>
              </span>
            </div>
          </div>
        </section>
      </AdminPanel>
    </AdminGrid>
  );
}
