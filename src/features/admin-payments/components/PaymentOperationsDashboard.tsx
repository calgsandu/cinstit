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
    tone: "border-sky-300 bg-sky-50 text-sky-950",
  },
  {
    label: "Pending prea vechi",
    value: data.stalePendingCount,
    tone: "border-amber-300 bg-amber-50 text-amber-950",
  },
  {
    label: "Fără callback",
    value: data.pendingWithoutCallbackCount,
    tone: "border-rose-300 bg-rose-50 text-rose-950",
  },
  {
    label: "Suspecte 24h",
    value: data.suspectPayments24h,
    tone: "border-violet-300 bg-violet-50 text-violet-950",
  },
  {
    label: "Callback invalid 24h",
    value: data.invalidCallbacks24h,
    tone: "border-orange-300 bg-orange-50 text-orange-950",
  },
  {
    label: "Incidente callback 24h",
    value: data.callbackIncidents24h,
    tone: "border-red-300 bg-red-50 text-red-950",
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
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <AdminPageHeader
          title="Operațiuni plăți MAIB"
          description="Observability operațional pentru pending, callback-uri respinse, plăți suspecte și reconcilieri."
          actions={<PaymentOperationsActionsClient />}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {summaryCards(data.summary).map((card) => (
            <div
              key={card.label}
              className={`rounded-[1.75rem] border p-5 ${card.tone}`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] opacity-75">
                {card.label}
              </p>
              <p className="mt-3 text-4xl font-anton">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section className="rounded-[2rem] border border-cinstit-brown/10 bg-white/70 p-5">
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

            <div className="mt-5 space-y-3">
              {data.stalePendingPayments.length === 0 ? (
                <p className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900">
                  Nu există plăți pending rămase peste pragul operațional.
                </p>
              ) : (
                data.stalePendingPayments.map((payment) => (
                  <div
                    key={payment.paymentId}
                    className="rounded-[1.25rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-cinstit-brown">
                          Comanda {payment.orderPublicId ?? "-"}
                        </p>
                        <p className="text-sm text-cinstit-brown/72">
                          Pay ID: {payment.providerPayId ?? "-"}
                        </p>
                      </div>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-950">
                        {payment.ageMinutes} min
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-cinstit-brown/76 sm:grid-cols-3">
                      <p>Status: {payment.status ?? "-"}</p>
                      <p>Gateway: {payment.gatewayStatus ?? "-"}</p>
                      <p>Ultim callback: {formatDateTime(payment.lastCallbackAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="space-y-6">
            <div className="rounded-[2rem] border border-cinstit-brown/10 bg-white/70 p-5">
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

              <div className="mt-5 space-y-3">
                {data.recentCallbackIncidents.length === 0 ? (
                  <p className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900">
                    Nu există incidente recente pe callback în ultimele 24h.
                  </p>
                ) : (
                  data.recentCallbackIncidents.map((incident, index) => (
                    <div
                      key={`${incident.createdAt ?? "incident"}-${index}`}
                      className="rounded-[1.25rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-cinstit-brown">
                          {incident.processingNote ?? "invalid_signature"}
                        </p>
                        <span className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-brown/60">
                          {formatDateTime(incident.createdAt)}
                        </span>
                      </div>
                      <div className="mt-3 grid gap-2 text-sm text-cinstit-brown/76">
                        <p>Comanda: {incident.orderPublicId ?? "-"}</p>
                        <p>Pay ID: {incident.providerPayId ?? "-"}</p>
                        <p>IP: {incident.sourceIp ?? "-"}</p>
                        <p>Semnătură validă: {incident.signatureValid ? "da" : "nu"}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-[2rem] border border-cinstit-brown/10 bg-white/70 p-5">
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

              <div className="mt-5 space-y-3">
                {data.recentSuspectPayments.length === 0 ? (
                  <p className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900">
                    Nu există plăți suspecte recente.
                  </p>
                ) : (
                  data.recentSuspectPayments.map((payment) => (
                    <div
                      key={payment.paymentId}
                      className="rounded-[1.25rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-cinstit-brown">
                          Comanda {payment.orderPublicId ?? "-"}
                        </p>
                        <span className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-brown/60">
                          {formatDateTime(payment.eventAt)}
                        </span>
                      </div>
                      <div className="mt-3 grid gap-2 text-sm text-cinstit-brown/76">
                        <p>Pay ID: {payment.providerPayId ?? "-"}</p>
                        <p>Status: {payment.status ?? "-"}</p>
                        <p>Gateway: {payment.gatewayStatus ?? "-"}</p>
                        <p>{payment.gatewayStatusMessage ?? "Fără mesaj suplimentar."}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-[2rem] border border-cinstit-brown/10 bg-[linear-gradient(160deg,rgba(78,31,0,0.95),rgba(116,81,45,0.96))] p-5 text-cinstit-secondary">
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
