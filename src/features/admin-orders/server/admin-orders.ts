import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  adrese,
  comenzi,
  evenimentePlata,
  imaginiProduse,
  itemeComanda,
  livrari,
  plati,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import type {
  AdminOrder,
  DeliveryStatus,
  OrderItem,
  OrderStatus,
} from "@/features/orders";
import { buildPaginationMeta, ensurePaginatedWindow } from "@/lib/pagination";
import {
  normalizeOrderStatus,
  parseOrThrow,
  normalizePaymentStatus,
  toIso,
} from "@/lib/utils/normalizers";
import {
  assessMaibRefundEligibility,
  createMaibRefund,
  getMaibPaymentInfo,
  isSuccessfulMaibRefundStatus,
  serializeMaibPayloadForStorage,
} from "@/lib/payments/maib";
import { logMaibOperationalEvent } from "@/lib/payments/maib-operations";
import { sendRefundConfirmationEmail } from "@/lib/notifications/refund-confirmation";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import { cancelOrderReservationForAdmin } from "@/features/commerce/server/checkout";
import { deriveRefundLifecycleUpdate } from "./refund-lifecycle";

type PaginatedOrderData = {
  orders: AdminOrder[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

const positiveNumberSchema = z.coerce.number().int().positive("ID invalid.");
const paginationInputSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  q: z.string().optional(),
  status: z
    .enum([
      "all",
      "in_asteptare",
      "platita",
      "in_livrare",
      "finalizata",
      "anulata",
      "in_retur",
    ])
    .optional(),
  date: z.enum(["all", "today", "week", "month"]).optional(),
});
const orderIdStringSchema = z.string().trim().min(1, "ID comanda invalid.");
const updateOrderStatusInputSchema = z.object({
  orderId: positiveNumberSchema,
  status: z.enum([
    "in_asteptare",
    "platita",
    "in_livrare",
    "finalizata",
    "anulata",
    "in_retur",
  ]),
});
const upsertDeliveryInputSchema = z.object({
  orderId: positiveNumberSchema,
  metoda: z.string().trim().max(100).optional(),
  curier: z.string().trim().max(100).optional(),
  telefon: z.string().trim().max(20).optional(),
  trackingCode: z.string().trim().max(255).optional(),
  cost: z.number().min(0).max(9999999999.99).optional(),
  status: z.enum(["pregatire", "expediata", "livrata", "retur"]),
});
const refundOrderPaymentInputSchema = z.object({
  orderId: positiveNumberSchema,
  amount: z.number().positive().max(9999999999.99).optional(),
});

const parseNumeric = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeNullable = (value?: unknown) => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized ? normalized : null;
};

const buildRefundEventKey = (
  paymentId: number,
  refundAmount: number,
  cumulativeRefundAmount: number,
  outcome: "completed" | "reversed" = "completed",
) =>
  `maib_refund:${paymentId}:${Math.round(refundAmount * 100)}:${Math.round(cumulativeRefundAmount * 100)}:${outcome}`;

const persistSuccessfulRefund = async (args: {
  orderId: number;
  paymentId: number;
  providerPayId: string;
  refundAmount: number;
  cumulativeRefundAmount: number;
  totalPaymentAmount: number;
  payload: string;
  nextOrderStatus: OrderStatus | null;
  nextDeliveryStatus: DeliveryStatus | null;
}) => {
  const isFullyRefunded =
    Math.abs(args.cumulativeRefundAmount - args.totalPaymentAmount) < 0.01;
  const newStatus = isFullyRefunded ? "rambursata" : "partial_rambursata";

  await db.transaction(async (tx) => {
    await tx
      .update(plati)
      .set({
        status: newStatus,
        refundAmount: args.cumulativeRefundAmount.toFixed(2),
        refundedAt: sql`now()`,
      })
      .where(eq(plati.id, args.paymentId));

    if (args.nextOrderStatus) {
      await tx
        .update(comenzi)
        .set({ status: args.nextOrderStatus })
        .where(eq(comenzi.id, args.orderId));
    }

    if (args.nextDeliveryStatus) {
      await tx
        .update(livrari)
        .set({ status: args.nextDeliveryStatus })
        .where(eq(livrari.comandaId, args.orderId));
    }

    await tx
      .insert(evenimentePlata)
      .values({
        plataId: args.paymentId,
        provider: "maib",
        eventType: "refund",
        eventKey: buildRefundEventKey(
          args.paymentId,
          args.refundAmount,
          args.cumulativeRefundAmount,
          "completed",
        ),
        providerPayId: args.providerPayId,
        signatureValida: true,
        payload: args.payload,
        processingNote: isFullyRefunded ? "refund_completed" : "partial_refund_completed",
        processedAt: sql`now()`,
      })
      .onConflictDoNothing();
  });
};

type RefundEmailOrderLine = {
  name: string;
  quantity: number;
  lineTotal: number;
  imageUrl: string | null;
};

const loadRefundEmailOrderLines = async (
  orderId: number,
): Promise<RefundEmailOrderLine[]> => {
  const rows = await db
    .select({
      id: itemeComanda.id,
      name: sql<string>`coalesce(${itemeComanda.numeProdusSnapshot}, ${produse.nume}, ${varianteProduse.nume}, 'Produs')`,
      quantity: itemeComanda.cantitate,
      unitPrice: itemeComanda.pretUnitar,
      imageUrl: imaginiProduse.url,
    })
    .from(itemeComanda)
    .leftJoin(varianteProduse, eq(varianteProduse.id, itemeComanda.variantaProdusId))
    .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(
      imaginiProduse,
      eq(imaginiProduse.variantaProdusId, itemeComanda.variantaProdusId),
    )
    .where(eq(itemeComanda.comandaId, orderId))
    .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt));

  const seenOrderItems = new Set<number>();
  return rows.map((row) => {
    if (seenOrderItems.has(row.id)) {
      return null;
    }

    seenOrderItems.add(row.id);
    const unitPrice = parseNumeric(row.unitPrice);
    return {
      name: row.name,
      quantity: row.quantity,
      lineTotal: Number((unitPrice * row.quantity).toFixed(2)),
      imageUrl: row.imageUrl,
    };
  }).filter((row): row is RefundEmailOrderLine => row !== null);
};

const buildRefundEmailEventKey = (paymentId: number, refundAmount: number) =>
  `refund_confirmation_email:${paymentId}:${Math.round(refundAmount * 100)}`;

const claimRefundConfirmationDispatch = async (args: {
  paymentId: number;
  providerPayId: string | null;
  refundAmount: number;
}) => {
  const eventKey = buildRefundEmailEventKey(args.paymentId, args.refundAmount);
  const [existing] = await db
    .select({
      id: evenimentePlata.id,
      processingNote: evenimentePlata.processingNote,
    })
    .from(evenimentePlata)
    .where(eq(evenimentePlata.eventKey, eventKey))
    .limit(1);

  if (!existing) {
    const [inserted] = await db
      .insert(evenimentePlata)
      .values({
        plataId: args.paymentId,
        provider: "maib",
        eventType: "refund_confirmation_email",
        eventKey,
        providerPayId: args.providerPayId,
        signatureValida: true,
        payload: JSON.stringify({
          paymentId: args.paymentId,
          refundAmount: args.refundAmount,
        }),
        processingNote: "refund_confirmation_email_processing",
        processedAt: sql`now()`,
      })
      .onConflictDoNothing()
      .returning({ id: evenimentePlata.id });

    if (inserted) {
      return {
        eventId: inserted.id,
      };
    }
  }

  if (existing?.processingNote === "refund_confirmation_email_sent") {
    return null;
  }

  if (existing?.processingNote === "refund_confirmation_email_processing") {
    return null;
  }

  if (existing?.processingNote === "refund_confirmation_email_failed") {
    const [updated] = await db
      .update(evenimentePlata)
      .set({
        processingNote: "refund_confirmation_email_processing",
        processedAt: sql`now()`,
      })
      .where(
        and(
          eq(evenimentePlata.id, existing.id),
          eq(evenimentePlata.processingNote, "refund_confirmation_email_failed"),
        ),
      )
      .returning({ id: evenimentePlata.id });

    if (updated) {
      return {
        eventId: updated.id,
      };
    }
  }

  return null;
};

const sendRefundConfirmationEmailIfNeeded = async (paymentId: number) => {
  const [paymentRow] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      providerPayId: plati.providerPayId,
      refundAmount: plati.refundAmount,
      currency: plati.currency,
      refundedAt: plati.refundedAt,
      guestEmail: comenzi.emailVizitator,
      userId: comenzi.userId,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(eq(plati.id, paymentId))
    .limit(1);

  if (!paymentRow?.orderPublicId) {
    return;
  }

  const refundAmount = parseNumeric(paymentRow.refundAmount);
  if (refundAmount <= 0) {
    return;
  }

  const dispatch = await claimRefundConfirmationDispatch({
    paymentId: paymentRow.paymentId,
    providerPayId: paymentRow.providerPayId,
    refundAmount,
  });

  if (!dispatch) {
    return;
  }

  try {
    const [orderLines, authUser] = await Promise.all([
      loadRefundEmailOrderLines(paymentRow.orderId),
      paymentRow.userId ? getNeonUserById(paymentRow.userId) : Promise.resolve(null),
    ]);

    const recipientEmail =
      normalizeNullable(paymentRow.guestEmail) ?? normalizeNullable(authUser?.email);
    if (!recipientEmail) {
      throw new Error("Nu exista email destinatar pentru confirmarea rambursarii.");
    }

    const delivery = await sendRefundConfirmationEmail({
      to: recipientEmail,
      orderPublicId: paymentRow.orderPublicId,
      refundAmount,
      currency: paymentRow.currency ?? "MDL",
      refundedAt: paymentRow.refundedAt ?? new Date().toISOString(),
      items: orderLines,
    });

    if (!delivery.delivered) {
      throw new Error("Serviciul de email transactional nu este configurat.");
    }

    await db
      .update(evenimentePlata)
      .set({
        processingNote: "refund_confirmation_email_sent",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, dispatch.eventId));

    logMaibOperationalEvent({
      event: "refund_confirmation_email_sent",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        refundedAmount: refundAmount,
      },
    });
  } catch (error) {
    await db
      .update(evenimentePlata)
      .set({
        processingNote: "refund_confirmation_email_failed",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, dispatch.eventId));

    logMaibOperationalEvent({
      event: "refund_confirmation_email_failed",
      severity: "warn",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        message: error instanceof Error ? error.message : "unknown_error",
      },
    });
  }
};

const normalizeDeliveryStatus = (value?: string | null): DeliveryStatus | null => {
  if (
    value === "pregatire" ||
    value === "expediata" ||
    value === "livrata" ||
    value === "retur"
  ) {
    return value;
  }
  return null;
};

const parseOrderIdCandidates = (raw: string) => {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return new Set<number>();

  const numericId = Number(trimmed);
  if (Number.isNaN(numericId) || !Number.isFinite(numericId) || numericId <= 0) {
    return new Set<number>();
  }

  return new Set<number>([numericId]);
};

const mapOrderWithRelations = ({
  orderRow,
  addressRows,
  paymentRows,
  deliveryRows,
  orderItemRows,
}: {
  orderRow: {
    id: number;
    userId: string | null;
    emailVizitator: string | null;
    telefon: string | null;
    esteGuest: boolean | null;
    subtotal: string | null;
    taxa: string | null;
    discount: string | null;
    total: string | null;
    status: string | null;
    createdAt: string | null;
    adresaId: number;
  };
  addressRows: Array<{
    id: number;
    strada: string;
    oras: string;
    regiune: string | null;
    codPostal: string | null;
    tara: string | null;
  }>;
  paymentRows: Array<{
    id: number;
    comandaId: number;
    provider: string | null;
    providerPayId: string | null;
    metoda: string | null;
    status: string | null;
    valoare: string | null;
    refundAmount: string | null;
    refundedAt: string | null;
    createdAt: string | null;
    raspunsRaw: string | null;
  }>;
  deliveryRows: Array<{
    id: number;
    comandaId: number;
    metoda: string | null;
    curier: string | null;
    telefon: string | null;
    trackingCode: string | null;
    cost: string | null;
    status: string | null;
  }>;
  orderItemRows: Array<{
    id: number;
    comandaId: number;
    variantaProdusId: number;
    cantitate: number;
    pretUnitar: string;
    numeProdusSnapshot: string;
    skuProdusSnapshot: string;
    productId: number | null;
    productSlug: string | null;
    productName: string | null;
    variantSlug: string | null;
    variantSku: string | null;
    variantImage: string | null;
  }>;
}): AdminOrder => {
  const addressById = new Map(
    addressRows.map((row) => [
      row.id,
      {
        id: row.id,
        strada: row.strada,
        oras: row.oras,
        regiune: row.regiune,
        codPostal: row.codPostal,
        tara: row.tara,
      },
    ]),
  );

  const payments: AdminOrder["plati"] = paymentRows.map((row) => ({
    id: row.id,
    provider: row.provider,
    providerPayId: row.providerPayId,
    metoda: row.metoda,
    status: normalizePaymentStatus(row.status),
    valoare: row.valoare ? String(row.valoare) : null,
    refundAmount: row.refundAmount ? String(row.refundAmount) : null,
    refundedAt: row.refundedAt ? toIso(row.refundedAt) : null,
    createdAt: toIso(row.createdAt),
    raspunsRaw: row.raspunsRaw,
  }));

  const latestDeliveryRow = deliveryRows[0] ?? null;
  const delivery = latestDeliveryRow
    ? {
        id: latestDeliveryRow.id,
        metoda: latestDeliveryRow.metoda,
        curier: latestDeliveryRow.curier,
        telefon: latestDeliveryRow.telefon,
        trackingCode: latestDeliveryRow.trackingCode,
        cost: latestDeliveryRow.cost ? String(latestDeliveryRow.cost) : null,
        status: normalizeDeliveryStatus(latestDeliveryRow.status),
      }
    : null;

  const seenOrderItems = new Set<string>();
  const items: OrderItem[] = [];
  orderItemRows.forEach((row) => {
    const dedupeKey = `${row.comandaId}:${row.id}`;
    if (seenOrderItems.has(dedupeKey)) return;
    seenOrderItems.add(dedupeKey);

    items.push({
      id: row.id,
      variantaProdusId: row.variantaProdusId,
      cantitate: row.cantitate,
      pretUnitar: String(row.pretUnitar),
      numeProdusSnapshot: row.numeProdusSnapshot,
      skuProdusSnapshot: row.skuProdusSnapshot,
      produs:
        row.productId && row.productSlug
          ? {
              id: row.productId,
              slug: row.productSlug,
              nume: row.productName ?? row.numeProdusSnapshot,
            }
          : undefined,
      varianta: row.variantSlug
        ? {
            id: row.variantaProdusId,
            slug: row.variantSlug,
            sku: row.variantSku,
            imagine: row.variantImage,
          }
        : undefined,
    });
  });

  return {
    id: orderRow.id,
    userId: orderRow.userId,
    emailVizitator: orderRow.emailVizitator,
    telefon: orderRow.telefon,
    esteGuest: orderRow.esteGuest ?? false,
    subtotal: orderRow.subtotal ? String(orderRow.subtotal) : null,
    taxa: orderRow.taxa ? String(orderRow.taxa) : null,
    discount: orderRow.discount ? String(orderRow.discount) : null,
    total: orderRow.total ? String(orderRow.total) : null,
    status: normalizeOrderStatus(orderRow.status),
    createdAt: toIso(orderRow.createdAt),
    items,
    adresa: addressById.get(orderRow.adresaId) ?? null,
    plati: payments,
    livrare: delivery,
  };
};

export const getAdminOrdersPageData = async ({
  page = 1,
  pageSize = 10,
  q,
  status,
  date,
}: {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: string;
  date?: string;
} = {}): Promise<PaginatedOrderData> => {
  const input = parseOrThrow(paginationInputSchema, {
    page,
    pageSize,
    q,
    status,
    date,
  });
  const normalizedSearch = input.q?.trim() ?? "";
  const hasSearch = normalizedSearch.length > 0;
  const searchLike = `%${normalizedSearch}%`;
  const searchFilter: SQL | undefined = hasSearch
    ? sql<boolean>`(
        cast(${comenzi.id} as text) ilike ${searchLike}
        or coalesce(${comenzi.userId}, '') ilike ${searchLike}
        or coalesce(${comenzi.emailVizitator}, '') ilike ${searchLike}
        or coalesce(${comenzi.telefon}, '') ilike ${searchLike}
        or exists (
          select 1
          from iteme_comanda ic
          where ic.comanda_id = ${comenzi.id}
            and (
              ic.nume_produs_snapshot ilike ${searchLike}
              or ic.sku_produs_snapshot ilike ${searchLike}
            )
        )
        or exists (
          select 1
          from adrese a
          where a.id = ${comenzi.adresaId}
            and (
              a.oras ilike ${searchLike}
              or a.strada ilike ${searchLike}
            )
        )
      )`
    : undefined;
  const statusFilter: SQL | undefined =
    input.status && input.status !== "all"
      ? sql<boolean>`${comenzi.status} = ${input.status}`
      : undefined;
  const dateFilter: SQL | undefined =
    input.date === "today"
      ? sql<boolean>`${comenzi.createdAt} >= date_trunc('day', now())`
      : input.date === "week"
        ? sql<boolean>`${comenzi.createdAt} >= date_trunc('week', now())`
        : input.date === "month"
          ? sql<boolean>`${comenzi.createdAt} >= date_trunc('month', now())`
          : undefined;
  const whereFilters = [searchFilter, statusFilter, dateFilter].filter(
    (value): value is SQL => Boolean(value),
  );
  const whereClause = whereFilters.length > 0 ? and(...whereFilters) : undefined;

  const [countRow] = whereClause
    ? await db
        .select({ total: sql<number>`count(*)` })
        .from(comenzi)
        .where(whereClause)
    : await db.select({ total: sql<number>`count(*)` }).from(comenzi);
  const totalItems = Number(countRow?.total ?? 0);
  const pagination = buildPaginationMeta({
    page: input.page ?? 1,
    pageSize: input.pageSize ?? 10,
    totalItems,
  });

  const orderRows = whereClause
    ? await db
        .select({
          id: comenzi.id,
          userId: comenzi.userId,
          emailVizitator: comenzi.emailVizitator,
          telefon: comenzi.telefon,
          esteGuest: comenzi.esteGuest,
          subtotal: comenzi.subtotal,
          taxa: comenzi.taxa,
          discount: comenzi.discount,
          total: comenzi.total,
          status: comenzi.status,
          createdAt: comenzi.createdAt,
          adresaId: comenzi.adresaId,
        })
        .from(comenzi)
        .where(whereClause)
        .orderBy(desc(comenzi.createdAt))
        .limit(pagination.pageSize)
        .offset(pagination.offset)
    : await db
        .select({
          id: comenzi.id,
          userId: comenzi.userId,
          emailVizitator: comenzi.emailVizitator,
          telefon: comenzi.telefon,
          esteGuest: comenzi.esteGuest,
          subtotal: comenzi.subtotal,
          taxa: comenzi.taxa,
          discount: comenzi.discount,
          total: comenzi.total,
          status: comenzi.status,
          createdAt: comenzi.createdAt,
          adresaId: comenzi.adresaId,
        })
        .from(comenzi)
        .orderBy(desc(comenzi.createdAt))
        .limit(pagination.pageSize)
        .offset(pagination.offset);

  if (orderRows.length === 0) {
    return {
      orders: [],
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalItems: pagination.totalItems,
        totalPages: pagination.totalPages,
      },
    };
  }

  const orderIds = orderRows.map((row) => row.id);
  const addressIds = Array.from(new Set(orderRows.map((row) => row.adresaId)));

  const [addressRows, paymentRows, deliveryRows, orderItemRows] =
    await Promise.all([
      db
        .select({
          id: adrese.id,
          strada: adrese.strada,
          oras: adrese.oras,
          regiune: adrese.regiune,
          codPostal: adrese.codPostal,
          tara: adrese.tara,
          numeDestinatar: adrese.numeDestinatar,
        })
        .from(adrese)
        .where(inArray(adrese.id, addressIds)),
      db
        .select({
          id: plati.id,
          comandaId: plati.comandaId,
          provider: plati.provider,
          providerPayId: plati.providerPayId,
          metoda: plati.metoda,
          status: plati.status,
          valoare: plati.valoare,
          refundAmount: plati.refundAmount,
          refundedAt: plati.refundedAt,
          createdAt: plati.createdAt,
          raspunsRaw: plati.raspunsRaw,
        })
        .from(plati)
        .where(inArray(plati.comandaId, orderIds))
        .orderBy(desc(plati.createdAt)),
      db
        .select({
          id: livrari.id,
          comandaId: livrari.comandaId,
          metoda: livrari.metoda,
          curier: livrari.curier,
          telefon: livrari.telefon,
          trackingCode: livrari.trackingCode,
          cost: livrari.cost,
          status: livrari.status,
        })
        .from(livrari)
        .where(inArray(livrari.comandaId, orderIds))
        .orderBy(desc(livrari.id)),
      db
        .select({
          id: itemeComanda.id,
          comandaId: itemeComanda.comandaId,
          variantaProdusId: itemeComanda.variantaProdusId,
          cantitate: itemeComanda.cantitate,
          pretUnitar: itemeComanda.pretUnitar,
          numeProdusSnapshot: itemeComanda.numeProdusSnapshot,
          skuProdusSnapshot: itemeComanda.skuProdusSnapshot,
          productId: produse.id,
          productSlug: produse.slug,
          productName: produse.nume,
          variantSlug: varianteProduse.slug,
          variantSku: varianteProduse.sku,
          variantImage: imaginiProduse.url,
        })
        .from(itemeComanda)
        .leftJoin(
          varianteProduse,
          eq(varianteProduse.id, itemeComanda.variantaProdusId),
        )
        .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
        .leftJoin(
          imaginiProduse,
          eq(imaginiProduse.variantaProdusId, itemeComanda.variantaProdusId),
        )
        .where(inArray(itemeComanda.comandaId, orderIds))
        .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
    ]);

  const addressById = new Map(
    addressRows.map((row) => [
      row.id,
      {
        id: row.id,
        strada: row.strada,
        oras: row.oras,
        regiune: row.regiune,
        codPostal: row.codPostal,
        tara: row.tara,
        numeDestinatar: row.numeDestinatar,
      },
    ]),
  );

  const paymentsByOrderId = new Map<number, AdminOrder["plati"]>();
  paymentRows.forEach((row) => {
    const bucket = paymentsByOrderId.get(row.comandaId) ?? [];
    bucket.push({
      id: row.id,
      provider: row.provider,
      providerPayId: row.providerPayId,
      metoda: row.metoda,
      status: normalizePaymentStatus(row.status),
      valoare: row.valoare ? String(row.valoare) : null,
      refundAmount: row.refundAmount ? String(row.refundAmount) : null,
      refundedAt: row.refundedAt ? toIso(row.refundedAt) : null,
      createdAt: toIso(row.createdAt),
      raspunsRaw: row.raspunsRaw,
    });
    paymentsByOrderId.set(row.comandaId, bucket);
  });

  const deliveryByOrderId = new Map<number, NonNullable<AdminOrder["livrare"]>>();
  deliveryRows.forEach((row) => {
    if (deliveryByOrderId.has(row.comandaId)) return;
    deliveryByOrderId.set(row.comandaId, {
      id: row.id,
      metoda: row.metoda,
      curier: row.curier,
      telefon: row.telefon,
      trackingCode: row.trackingCode,
      cost: row.cost ? String(row.cost) : null,
      status: normalizeDeliveryStatus(row.status),
    });
  });

  const itemsByOrderId = new Map<number, OrderItem[]>();
  const seenOrderItems = new Set<string>();
  orderItemRows.forEach((row) => {
    const dedupeKey = `${row.comandaId}:${row.id}`;
    if (seenOrderItems.has(dedupeKey)) return;
    seenOrderItems.add(dedupeKey);

    const bucket = itemsByOrderId.get(row.comandaId) ?? [];
    bucket.push({
      id: row.id,
      variantaProdusId: row.variantaProdusId,
      cantitate: row.cantitate,
      pretUnitar: String(row.pretUnitar),
      numeProdusSnapshot: row.numeProdusSnapshot,
      skuProdusSnapshot: row.skuProdusSnapshot,
      produs:
        row.productId && row.productSlug
          ? {
              id: row.productId,
              slug: row.productSlug,
              nume: row.productName ?? row.numeProdusSnapshot,
            }
          : undefined,
      varianta: row.variantSlug
        ? {
            id: row.variantaProdusId,
            slug: row.variantSlug,
            sku: row.variantSku,
            imagine: row.variantImage,
          }
        : undefined,
    });
    itemsByOrderId.set(row.comandaId, bucket);
  });

  const orders = ensurePaginatedWindow(
    orderRows.map((row) => {
      const adresa = addressById.get(row.adresaId) ?? null;
      const numeDestinatar = adresa?.numeDestinatar ?? null;
      return {
        id: row.id,
        userId: row.userId,
        emailVizitator: row.emailVizitator,
        telefon: row.telefon,
        esteGuest: row.esteGuest ?? false,
        customerName: numeDestinatar ?? (row.esteGuest ? "Guest" : null),
        customerEmail: row.esteGuest ? (row.emailVizitator ?? null) : null,
        subtotal: row.subtotal ? String(row.subtotal) : null,
        taxa: row.taxa ? String(row.taxa) : null,
        discount: row.discount ? String(row.discount) : null,
        total: row.total ? String(row.total) : null,
        status: normalizeOrderStatus(row.status),
        createdAt: toIso(row.createdAt),
        items: itemsByOrderId.get(row.id) ?? [],
        adresa,
        plati: paymentsByOrderId.get(row.id) ?? [],
        livrare: deliveryByOrderId.get(row.id) ?? null,
      };
    }),
    pagination,
  );

  return {
    orders,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalItems: pagination.totalItems,
      totalPages: pagination.totalPages,
    },
  };
};

export const getAdminOrderDetailsData = async (rawOrderId: string) => {
  const input = parseOrThrow(orderIdStringSchema, rawOrderId);
  const candidates = parseOrderIdCandidates(input);
  if (candidates.size === 0) {
    return { order: null };
  }

  const orderId = [...candidates][0];
  const [orderRow] = await db
    .select({
      id: comenzi.id,
      userId: comenzi.userId,
      emailVizitator: comenzi.emailVizitator,
      telefon: comenzi.telefon,
      esteGuest: comenzi.esteGuest,
      subtotal: comenzi.subtotal,
      taxa: comenzi.taxa,
      discount: comenzi.discount,
      total: comenzi.total,
      status: comenzi.status,
      createdAt: comenzi.createdAt,
      adresaId: comenzi.adresaId,
    })
    .from(comenzi)
    .where(eq(comenzi.id, orderId))
    .limit(1);

  if (!orderRow) {
    return { order: null };
  }

  const [addressRows, paymentRows, deliveryRows, orderItemRows, neonUser] = await Promise.all([
    db
      .select({
        id: adrese.id,
        strada: adrese.strada,
        oras: adrese.oras,
        regiune: adrese.regiune,
        codPostal: adrese.codPostal,
        tara: adrese.tara,
        numeDestinatar: adrese.numeDestinatar,
      })
      .from(adrese)
      .where(eq(adrese.id, orderRow.adresaId)),
    db
      .select({
        id: plati.id,
        comandaId: plati.comandaId,
        provider: plati.provider,
        providerPayId: plati.providerPayId,
        metoda: plati.metoda,
        status: plati.status,
        valoare: plati.valoare,
        refundAmount: plati.refundAmount,
        refundedAt: plati.refundedAt,
        createdAt: plati.createdAt,
        raspunsRaw: plati.raspunsRaw,
      })
      .from(plati)
      .where(eq(plati.comandaId, orderRow.id))
      .orderBy(desc(plati.createdAt)),
    db
      .select({
        id: livrari.id,
        comandaId: livrari.comandaId,
        metoda: livrari.metoda,
        curier: livrari.curier,
        telefon: livrari.telefon,
        trackingCode: livrari.trackingCode,
        cost: livrari.cost,
        status: livrari.status,
      })
      .from(livrari)
      .where(eq(livrari.comandaId, orderRow.id))
      .orderBy(desc(livrari.id)),
    db
      .select({
        id: itemeComanda.id,
        comandaId: itemeComanda.comandaId,
        variantaProdusId: itemeComanda.variantaProdusId,
        cantitate: itemeComanda.cantitate,
        pretUnitar: itemeComanda.pretUnitar,
        numeProdusSnapshot: itemeComanda.numeProdusSnapshot,
        skuProdusSnapshot: itemeComanda.skuProdusSnapshot,
        productId: produse.id,
        productSlug: produse.slug,
        productName: produse.nume,
        variantSlug: varianteProduse.slug,
        variantSku: varianteProduse.sku,
        variantImage: imaginiProduse.url,
      })
      .from(itemeComanda)
      .leftJoin(
        varianteProduse,
        eq(varianteProduse.id, itemeComanda.variantaProdusId),
      )
      .leftJoin(produse, eq(produse.id, varianteProduse.produsId))
      .leftJoin(
        imaginiProduse,
        eq(imaginiProduse.variantaProdusId, itemeComanda.variantaProdusId),
      )
      .where(eq(itemeComanda.comandaId, orderRow.id))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
    orderRow.userId ? getNeonUserById(orderRow.userId) : Promise.resolve(null),
  ]);

  const adresaRow = addressRows[0] ?? null;
  const order = mapOrderWithRelations({
    orderRow,
    addressRows,
    paymentRows,
    deliveryRows,
    orderItemRows,
  });

  order.customerName = orderRow.esteGuest
    ? (adresaRow?.numeDestinatar ?? "Guest")
    : (neonUser?.name ?? adresaRow?.numeDestinatar ?? null);
  order.customerEmail = orderRow.esteGuest
    ? (orderRow.emailVizitator ?? null)
    : (neonUser?.email ?? null);

  return { order };
};

export const updateAdminOrderStatus = async ({
  orderId,
  status,
}: {
  orderId: number;
  status: OrderStatus;
}) => {
  const input = parseOrThrow(updateOrderStatusInputSchema, { orderId, status });
  if (input.status === "anulata") {
    await cancelOrderReservationForAdmin({
      orderId: input.orderId,
    });
    return;
  }

  const [updated] = await db
    .update(comenzi)
    .set({ status: input.status })
    .where(eq(comenzi.id, input.orderId))
    .returning({ id: comenzi.id });

  if (!updated) {
    throw new Error("Comanda nu a fost gasita.");
  }
};

export const upsertAdminOrderDelivery = async ({
  orderId,
  metoda,
  curier,
  telefon,
  trackingCode,
  cost,
  status,
}: {
  orderId: number;
  metoda?: string;
  curier?: string;
  telefon?: string;
  trackingCode?: string;
  cost?: number;
  status: DeliveryStatus;
}) => {
  const input = parseOrThrow(upsertDeliveryInputSchema, {
    orderId,
    metoda,
    curier,
    telefon,
    trackingCode,
    cost,
    status,
  });
  const normalized = {
    metoda: input.metoda?.trim() || null,
    curier: input.curier?.trim() || null,
    telefon: input.telefon?.trim() || null,
    trackingCode: input.trackingCode?.trim() || null,
    cost:
      typeof input.cost === "number" && Number.isFinite(input.cost)
        ? String(input.cost)
        : null,
    status: input.status,
  };

  try {
    await db
      .insert(livrari)
      .values({
        comandaId: input.orderId,
        ...normalized,
      })
      .onConflictDoUpdate({
        target: livrari.comandaId,
        set: normalized,
      });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes("foreign key")
    ) {
      throw new Error("Comanda nu a fost gasita.");
    }
    throw error;
  }
};

export const refundAdminOrderPayment = async ({
  orderId,
  amount,
}: {
  orderId: number;
  amount?: number;
}) => {
  const input = parseOrThrow(refundOrderPaymentInputSchema, { orderId, amount });

  const [payment] = await db
    .select({
      paymentId: plati.id,
      provider: plati.provider,
      providerPayId: plati.providerPayId,
      paymentStatus: plati.status,
      paymentAmount: plati.valoare,
      existingRefundAmount: plati.refundAmount,
      orderStatus: comenzi.status,
      deliveryStatus: livrari.status,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .leftJoin(livrari, eq(livrari.comandaId, comenzi.id))
    .where(eq(plati.comandaId, input.orderId))
    .orderBy(desc(plati.createdAt))
    .limit(1);

  if (!payment) {
    throw new Error("Comanda nu are o plata disponibila pentru refund.");
  }

  if (payment.provider !== "maib") {
    throw new Error("Refund-ul este disponibil doar pentru platile MAIB.");
  }

  const alreadyRefunded = parseNumeric(payment.existingRefundAmount);
  const totalPaymentAmount = parseNumeric(payment.paymentAmount);

  const eligibility = assessMaibRefundEligibility({
    providerPayId: payment.providerPayId,
    paymentStatus: normalizePaymentStatus(payment.paymentStatus),
    paymentAmount: totalPaymentAmount,
    requestedAmount: input.amount,
    alreadyRefundedAmount: alreadyRefunded,
  });

  if (!eligibility.eligible) {
    switch (eligibility.reason) {
      case "missing_provider_pay_id":
        throw new Error("Plata nu are un Pay ID MAIB valid pentru refund.");
      case "already_refunded":
        throw new Error("Plata a fost deja rambursata.");
      case "payment_not_captured":
        throw new Error("Refund-ul este permis doar pentru platile confirmate.");
      case "refund_amount_exceeds_payment":
        throw new Error("Suma refund-ului nu poate depasi suma platita.");
      case "invalid_refund_amount":
        throw new Error("Suma refund-ului este invalida.");
      default:
        throw new Error("Refund-ul nu poate fi procesat pentru aceasta plata.");
    }
  }

  const cumulativeRefundAmount =
    Math.round((alreadyRefunded + eligibility.refundAmount) * 100) / 100;
  const isFullRefund = Math.abs(cumulativeRefundAmount - totalPaymentAmount) < 0.001;
  const refundLifecycle = deriveRefundLifecycleUpdate({
    isFullRefund,
    currentOrderStatus: normalizeOrderStatus(payment.orderStatus),
    currentDeliveryStatus: normalizeDeliveryStatus(payment.deliveryStatus),
  });
  const refund = await createMaibRefund({
    payId: payment.providerPayId!,
    refundAmount: isFullRefund ? undefined : eligibility.refundAmount,
  });
  const actualCumulative =
    Math.round((alreadyRefunded + refund.refundAmount) * 100) / 100;
  const refundPayload = serializeMaibPayloadForStorage({
    type: "refund",
    request: {
      payId: payment.providerPayId,
      refundAmount: isFullRefund ? null : eligibility.refundAmount,
    },
    response: refund,
  });

  if (!isSuccessfulMaibRefundStatus(refund.status)) {
    await db
      .insert(evenimentePlata)
      .values({
        plataId: payment.paymentId,
        provider: "maib",
        eventType: "refund",
        eventKey: buildRefundEventKey(
          payment.paymentId,
          refund.refundAmount,
          actualCumulative,
          "reversed",
        ),
        providerPayId: refund.payId,
        signatureValida: true,
        payload: refundPayload,
        processingNote: "refund_reversed",
        processedAt: sql`now()`,
      })
      .onConflictDoNothing();

    throw new Error(
      refund.statusMessage ||
        "MAIB nu a confirmat refund-ul. Plata este deja refundata sau operatiunea a fost respinsa.",
    );
  }

  try {
    await persistSuccessfulRefund({
      orderId: input.orderId,
      paymentId: payment.paymentId,
      providerPayId: refund.payId,
      refundAmount: refund.refundAmount,
      cumulativeRefundAmount: actualCumulative,
      totalPaymentAmount,
      payload: refundPayload,
      nextOrderStatus: refundLifecycle.nextOrderStatus,
      nextDeliveryStatus: refundLifecycle.nextDeliveryStatus,
    });
  } catch (error) {
    logMaibOperationalEvent({
      event: "refund_persist_failed",
      severity: "error",
      meta: {
        paymentId: payment.paymentId,
        providerPayId: payment.providerPayId,
        refundedAmount: refund.refundAmount,
        message: error instanceof Error ? error.message : "unknown_error",
      },
    });

    let paymentInfo: Awaited<ReturnType<typeof getMaibPaymentInfo>>;
    try {
      paymentInfo = await getMaibPaymentInfo(payment.providerPayId!);
    } catch {
      throw new Error(
        "MAIB a confirmat refund-ul, dar persistarea locală a eșuat și starea nu a putut fi reverificată. Rulează reconcilierea înainte de altă operațiune financiară.",
      );
    }

    const reportedRefundedAmount = Number(paymentInfo.refundAmount ?? 0);
    if (reportedRefundedAmount + 0.001 < refund.refundAmount) {
      throw new Error(
        "MAIB a confirmat refund-ul, dar aplicația nu a putut confirma încă suma rambursată. Rulează reconcilierea înainte de altă operațiune financiară.",
      );
    }

    await persistSuccessfulRefund({
      orderId: input.orderId,
      paymentId: payment.paymentId,
      providerPayId: refund.payId,
      refundAmount: refund.refundAmount,
      cumulativeRefundAmount: actualCumulative,
      totalPaymentAmount,
      payload: refundPayload,
      nextOrderStatus: refundLifecycle.nextOrderStatus,
      nextDeliveryStatus: refundLifecycle.nextDeliveryStatus,
    });
  }

  await sendRefundConfirmationEmailIfNeeded(payment.paymentId);

  return {
    paymentId: payment.paymentId,
    refundedAmount: refund.refundAmount,
    orderStatus: refundLifecycle.resultingOrderStatus,
  };
};
