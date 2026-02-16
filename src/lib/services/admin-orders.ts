import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  adrese,
  comenzi,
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
  PaymentStatus,
} from "@/components/admin/orders/types";

const toIso = (value?: string | null) => {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
};

const normalizeOrderStatus = (value?: string | null): OrderStatus => {
  if (
    value === "in_asteptare" ||
    value === "platita" ||
    value === "in_livrare" ||
    value === "finalizata" ||
    value === "anulata" ||
    value === "in_retur"
  ) {
    return value;
  }
  return "in_asteptare";
};

const normalizePaymentStatus = (value?: string | null): PaymentStatus | null => {
  if (value === "initiata" || value === "reusita" || value === "esuat") {
    return value;
  }
  return null;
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
  if (!trimmed) return new Set<number>();

  const normalizedDigits = trimmed.replace(/\D/g, "");
  const numericId = Number(normalizedDigits || trimmed);
  const candidates = new Set<number>();

  if (!Number.isNaN(numericId) && Number.isFinite(numericId)) {
    candidates.add(numericId);
  }

  if (normalizedDigits) {
    const fromDigits = Number(normalizedDigits);
    if (!Number.isNaN(fromDigits) && Number.isFinite(fromDigits)) {
      candidates.add(fromDigits);
    }
  }

  return candidates;
};

export const getAdminOrdersPageData = async (): Promise<AdminOrder[]> => {
  const orderRows = await db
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
    .orderBy(desc(comenzi.createdAt));

  if (orderRows.length === 0) {
    return [];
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
        })
        .from(adrese)
        .where(inArray(adrese.id, addressIds)),
      db
        .select({
          id: plati.id,
          comandaId: plati.comandaId,
          metoda: plati.metoda,
          status: plati.status,
          valoare: plati.valoare,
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
      },
    ]),
  );

  const paymentsByOrderId = new Map<number, AdminOrder["plati"]>();
  paymentRows.forEach((row) => {
    const bucket = paymentsByOrderId.get(row.comandaId) ?? [];
    bucket.push({
      id: row.id,
      metoda: row.metoda,
      status: normalizePaymentStatus(row.status),
      valoare: row.valoare ? String(row.valoare) : null,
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

  return orderRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    emailVizitator: row.emailVizitator,
    telefon: row.telefon,
    esteGuest: row.esteGuest ?? false,
    subtotal: row.subtotal ? String(row.subtotal) : null,
    taxa: row.taxa ? String(row.taxa) : null,
    discount: row.discount ? String(row.discount) : null,
    total: row.total ? String(row.total) : null,
    status: normalizeOrderStatus(row.status),
    createdAt: toIso(row.createdAt),
    items: itemsByOrderId.get(row.id) ?? [],
    adresa: addressById.get(row.adresaId) ?? null,
    plati: paymentsByOrderId.get(row.id) ?? [],
    livrare: deliveryByOrderId.get(row.id) ?? null,
  }));
};

export const getAdminOrderDetailsData = async (rawOrderId: string) => {
  const orders = await getAdminOrdersPageData();
  const candidates = parseOrderIdCandidates(rawOrderId);
  if (candidates.size === 0) {
    return { order: null };
  }

  const order = orders.find((candidate) => candidates.has(candidate.id)) ?? null;
  return { order };
};
