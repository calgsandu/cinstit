import { pool } from "@/lib/db";
import type { PaymentOperationsSummary } from "@/lib/payments/maib-operations";

type NumberRow = {
  value: string | number | null;
};

type StalePendingRow = {
  payment_id: number;
  order_public_id: string | null;
  provider_pay_id: string | null;
  status: string | null;
  gateway_status: string | null;
  created_at: string | null;
  last_callback_at: string | null;
  last_synced_at: string | null;
  age_minutes: string | number | null;
};

type SuspectPaymentRow = {
  payment_id: number;
  order_public_id: string | null;
  provider_pay_id: string | null;
  gateway_status: string | null;
  gateway_status_message: string | null;
  status: string | null;
  event_at: string | null;
};

type CallbackIncidentRow = {
  created_at: string | null;
  processing_note: string | null;
  source_ip: string | null;
  provider_pay_id: string | null;
  signature_valida: boolean | null;
  order_public_id: string | null;
  payment_status: string | null;
};

const toNumber = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export type AdminPaymentOperationsData = {
  generatedAt: string;
  staleThresholdMinutes: number;
  summary: PaymentOperationsSummary;
  stalePendingPayments: Array<{
    paymentId: number;
    orderPublicId: string | null;
    providerPayId: string | null;
    status: string | null;
    gatewayStatus: string | null;
    createdAt: string | null;
    lastCallbackAt: string | null;
    lastSyncedAt: string | null;
    ageMinutes: number;
  }>;
  recentSuspectPayments: Array<{
    paymentId: number;
    orderPublicId: string | null;
    providerPayId: string | null;
    gatewayStatus: string | null;
    gatewayStatusMessage: string | null;
    status: string | null;
    eventAt: string | null;
  }>;
  recentCallbackIncidents: Array<{
    createdAt: string | null;
    processingNote: string | null;
    sourceIp: string | null;
    providerPayId: string | null;
    signatureValid: boolean;
    orderPublicId: string | null;
    paymentStatus: string | null;
  }>;
};

export const getAdminPaymentOperationsData = async () => {
  const staleThresholdMinutes = Math.max(
    10,
    Number(process.env.MAIB_PENDING_ALERT_MINUTES ?? "20") || 20,
  );

  const [
    activePendingResult,
    stalePendingResult,
    pendingWithoutCallbackResult,
    suspectPaymentsResult,
    invalidCallbacksResult,
    callbackIncidentsResult,
    stalePendingRowsResult,
    recentSuspectPaymentsResult,
    recentCallbackIncidentsResult,
  ] = await Promise.all([
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from plati
        where status in ('initiata', 'in_asteptare', 'procesare', 'autorizata')
      `,
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from plati
        where status in ('initiata', 'in_asteptare', 'procesare', 'autorizata')
          and created_at < now() - ($1::int * interval '1 minute')
      `,
      [staleThresholdMinutes],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from plati
        where status in ('initiata', 'in_asteptare', 'procesare', 'autorizata')
          and last_callback_at is null
          and created_at < now() - ($1::int * interval '1 minute')
      `,
      [staleThresholdMinutes],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from plati
        where status = 'suspecta'
          and coalesce(processed_at, last_callback_at, last_synced_at, created_at) >= now() - interval '24 hours'
      `,
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from evenimente_plata
        where signature_valida = false
          and created_at >= now() - interval '24 hours'
      `,
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from evenimente_plata
        where created_at >= now() - interval '24 hours'
          and (
            signature_valida = false
            or processing_note is not null
          )
      `,
    ),
    pool.query<StalePendingRow>(
      `
        select
          p.id as payment_id,
          c.public_id as order_public_id,
          p.provider_pay_id,
          p.status,
          p.gateway_status,
          p.created_at,
          p.last_callback_at,
          p.last_synced_at,
          extract(epoch from (now() - p.created_at)) / 60 as age_minutes
        from plati p
        inner join comenzi c on c.id = p.comanda_id
        where p.status in ('initiata', 'in_asteptare', 'procesare', 'autorizata')
          and p.created_at < now() - ($1::int * interval '1 minute')
        order by p.created_at asc
        limit 10
      `,
      [staleThresholdMinutes],
    ),
    pool.query<SuspectPaymentRow>(
      `
        select
          p.id as payment_id,
          c.public_id as order_public_id,
          p.provider_pay_id,
          p.gateway_status,
          p.gateway_status_message,
          p.status,
          coalesce(p.processed_at, p.last_callback_at, p.last_synced_at, p.created_at) as event_at
        from plati p
        inner join comenzi c on c.id = p.comanda_id
        where p.status = 'suspecta'
        order by coalesce(p.processed_at, p.last_callback_at, p.last_synced_at, p.created_at) desc
        limit 10
      `,
    ),
    pool.query<CallbackIncidentRow>(
      `
        select
          e.created_at,
          e.processing_note,
          e.source_ip,
          e.provider_pay_id,
          e.signature_valida,
          c.public_id as order_public_id,
          p.status as payment_status
        from evenimente_plata e
        left join plati p on p.id = e.plata_id
        left join comenzi c on c.id = p.comanda_id
        where e.created_at >= now() - interval '24 hours'
          and (
            e.signature_valida = false
            or e.processing_note is not null
          )
        order by e.created_at desc
        limit 12
      `,
    ),
  ]);

  const summary: PaymentOperationsSummary = {
    activePendingCount: toNumber(activePendingResult.rows[0]?.value),
    stalePendingCount: toNumber(stalePendingResult.rows[0]?.value),
    pendingWithoutCallbackCount: toNumber(
      pendingWithoutCallbackResult.rows[0]?.value,
    ),
    suspectPayments24h: toNumber(suspectPaymentsResult.rows[0]?.value),
    invalidCallbacks24h: toNumber(invalidCallbacksResult.rows[0]?.value),
    callbackIncidents24h: toNumber(callbackIncidentsResult.rows[0]?.value),
  };

  return {
    generatedAt: new Date().toISOString(),
    staleThresholdMinutes,
    summary,
    stalePendingPayments: stalePendingRowsResult.rows.map((row) => ({
      paymentId: row.payment_id,
      orderPublicId: row.order_public_id,
      providerPayId: row.provider_pay_id,
      status: row.status,
      gatewayStatus: row.gateway_status,
      createdAt: row.created_at,
      lastCallbackAt: row.last_callback_at,
      lastSyncedAt: row.last_synced_at,
      ageMinutes: Math.max(0, Math.round(toNumber(row.age_minutes))),
    })),
    recentSuspectPayments: recentSuspectPaymentsResult.rows.map((row) => ({
      paymentId: row.payment_id,
      orderPublicId: row.order_public_id,
      providerPayId: row.provider_pay_id,
      gatewayStatus: row.gateway_status,
      gatewayStatusMessage: row.gateway_status_message,
      status: row.status,
      eventAt: row.event_at,
    })),
    recentCallbackIncidents: recentCallbackIncidentsResult.rows.map((row) => ({
      createdAt: row.created_at,
      processingNote: row.processing_note,
      sourceIp: row.source_ip,
      providerPayId: row.provider_pay_id,
      signatureValid: Boolean(row.signature_valida),
      orderPublicId: row.order_public_id,
      paymentStatus: row.payment_status,
    })),
  } satisfies AdminPaymentOperationsData;
};
