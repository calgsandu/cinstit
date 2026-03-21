import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { and, desc, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  adrese,
  administrareStock,
  comenzi,
  cosuri,
  evenimentePlata,
  imaginiProduse,
  itemeComanda,
  itemeCos,
  plati,
  preturi,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import { logMaibOperationalEvent } from "@/lib/payments/maib-operations";
import {
  createCheckoutResultAccessToken,
  verifyCheckoutResultAccessToken,
} from "@/lib/payments/checkout-result-access";
import {
  MaibApiError,
  assessMaibPaymentMatch,
  assertAllowedMaibPayUrl,
  buildMaibEventKey,
  buildPaymentIdempotencyKey,
  createMaibDirectPayment,
  extractBestEffortIpv4,
  getAllowedMaibCallbackIps,
  getMaibCallbackAcknowledgement,
  getMaibPaymentInfo,
  getMaibPayloadRetentionDays,
  getMaibCallbackIpPolicy,
  getMaibSignatureKey,
  hashMaibSignatureForStorage,
  isAllowedMaibPayUrl,
  isAllowedMaibCallbackIp,
  isRetryableMaibEventProcessingNote,
  mapMaibStatusToInternalStatus,
  parseMaibCallbackPayload,
  serializeMaibPayloadForStorage,
  shouldIgnoreMaibStatusRegression,
  verifyMaibSignature,
  type InternalPaymentStatus,
  type MaibGatewayUpdateNote,
} from "@/lib/payments/maib";
import { sendPaymentConfirmationEmail } from "@/lib/notifications/payment-confirmation";
import { sendAdminOrderNotificationEmail } from "@/lib/notifications/admin-order-notification";
import {
  sendOrderPlacedAdminEmail,
  sendOrderPlacedCustomerEmail,
} from "@/lib/notifications/order-placement";
import { getCartSnapshot, type CartSnapshot } from "@/features/commerce/server/cart";
import {
  consumeGuestCodVerificationTx,
  isGuestCashOnDeliveryEnabled,
  prepareGuestCodVerificationForCheckout,
  type PreparedGuestCodVerification,
} from "@/features/commerce/server/guest-cod-verification";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import { getTrustedClientIp } from "@/lib/security/client-request";
import { companyProfile } from "@/lib/site/compliance";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

type CheckoutAddress = {
  id: number;
  label: string | null;
  numeDestinatar: string | null;
  telefon: string | null;
  oras: string;
  strada: string;
  regiune: string | null;
  codPostal: string | null;
  tara: string | null;
  esteDefault: boolean;
};

type CheckoutCartItem = {
  variantId: number;
  productName: string;
  productSlug: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  sku: string | null;
  image: string | null;
};

type QuickCheckoutItem = CheckoutCartItem;

type ActivePaymentSummary = {
  paymentId: number;
  orderId: number;
  orderPublicId: string | null;
  provider: string | null;
  method: string | null;
  payUrl: string | null;
  providerPayId: string | null;
  status: InternalPaymentStatus;
  gatewayStatus: string | null;
  total: string | null;
  currency: string | null;
  createdAt: string | null;
  expiresAt: string | null;
};

type CheckoutOrderLine = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl: string | null;
};

const activePaymentStatuses: InternalPaymentStatus[] = [
  "initiata",
  "in_asteptare",
  "procesare",
  "autorizata",
];

const failedPaymentStatuses: InternalPaymentStatus[] = ["esuat", "expirata"];
const cancelledPaymentStatuses: InternalPaymentStatus[] = ["anulata"];
const terminalUnpaidPaymentStatuses: InternalPaymentStatus[] = [
  ...failedPaymentStatuses,
  ...cancelledPaymentStatuses,
];
const completedPaymentStatuses: InternalPaymentStatus[] = ["reusita", "rambursata"];
const RETENTION_REDACTED_EVENT_PAYLOAD = JSON.stringify({
  redacted: true,
  reason: "retention_expired",
});
const MAIB_MAX_ITEMS = 50;
const MAIB_MAX_ITEM_NAME_LENGTH = 128;
const MAIB_MAX_EMAIL_LENGTH = 40;
const checkoutCustomerEmailSchema = z
  .string()
  .trim()
  .email("Adresa de email nu este valida.")
  .max(
    MAIB_MAX_EMAIL_LENGTH,
    `Adresa de email trebuie sa aiba cel mult ${MAIB_MAX_EMAIL_LENGTH} caractere.`,
  );

const checkoutInputSchema = z
  .object({
    idempotencyKey: z.string().trim().min(8).max(64),
    paymentMethod: z.enum(["card", "cash_on_delivery"]).default("card"),
    guestCodVerificationToken: z.string().trim().max(1024).optional(),
    addressMode: z.enum(["saved", "manual"]).default("manual"),
    savedAddressId: z.number().int().positive().optional(),
    email: z
      .string()
      .trim()
      .max(
        MAIB_MAX_EMAIL_LENGTH,
        `Adresa de email trebuie sa aiba cel mult ${MAIB_MAX_EMAIL_LENGTH} caractere.`,
      )
      .optional()
      .default(""),
    phone: z.string().trim().min(5, "Telefonul este obligatoriu.").max(20),
    clientName: z
      .string()
      .trim()
      .min(2, "Numele destinatarului este obligatoriu.")
      .max(128),
    oras: z.string().trim().max(100).optional().default(""),
    strada: z.string().trim().max(255).optional().default(""),
    regiune: z.string().trim().max(100).optional().default(""),
    codPostal: z.string().trim().max(20).optional().default(""),
    tara: z.string().trim().min(2).max(100).optional().default("MD"),
    saveAddress: z.boolean().optional().default(false),
    consent: z.boolean().refine((value) => value, {
      message:
        "Trebuie sa accepti Termenii si Conditiile pentru a trimite comanda.",
    }),
  })
  .superRefine((value, ctx) => {
    if (value.email && !checkoutCustomerEmailSchema.safeParse(value.email).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Adresa de email nu este valida.",
      });
    }

    if (value.addressMode === "saved" && !value.savedAddressId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["savedAddressId"],
        message: "Selectează o adresă salvată.",
      });
    }

    if (value.addressMode === "manual") {
      if (!value.oras.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["oras"],
          message: "Orașul este obligatoriu.",
        });
      }

      if (!value.strada.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["strada"],
          message: "Strada este obligatorie.",
        });
      }
    }
  });

const quickCheckoutInputSchema = checkoutInputSchema.extend({
  variantId: z.number().int().positive("Produs invalid."),
  quantity: z.number().int().min(1).max(10).default(1),
});

const isGuestUserId = (value: string) => value.startsWith("guest_");

const parseNumeric = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toAmountMinor = (value: number) => Math.round(value * 100);

const getActivePriceValue = (
  rows: Array<{
    tip: "standard" | "reducere" | "promo";
    valoare: string | number;
    validDin: string | null;
    validPana: string | null;
    createdAt: string | null;
  }>,
) => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activeRows = rows.filter((row) => {
    const start = new Date(row.validDin ?? 0).getTime();
    const end = row.validPana ? new Date(row.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  activeRows.sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;

    const byStart =
      new Date(right.validDin ?? 0).getTime() - new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;

    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  return activeRows[0] ? parseNumeric(activeRows[0].valoare) : 0;
};

const normalizeNullable = (value?: unknown) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const sanitizeStoredMaibPayUrl = (value?: string | null) => {
  const normalized = normalizeNullable(value);
  if (!normalized) {
    return null;
  }

  return isAllowedMaibPayUrl({ payUrl: normalized }) ? normalized : null;
};

const resolveCheckoutCustomerEmail = (
  guestEmail?: string | null,
  authEmail?: string | null,
) => {
  const candidate = normalizeNullable(guestEmail) ?? normalizeNullable(authEmail);

  if (!candidate) {
    throw new Error("Emailul este obligatoriu pentru checkout.");
  }

  const parsed = checkoutCustomerEmailSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Adresa de email nu este valida.");
  }

  return parsed.data;
};

const isGuestCashOnDeliveryRequest = (args: {
  checkoutOwnerId: string;
  authUserId: string | null;
  paymentMethod: "card" | "cash_on_delivery";
}) =>
  !args.authUserId &&
  isGuestUserId(args.checkoutOwnerId) &&
  args.paymentMethod === "cash_on_delivery";

const toMaibItemName = (name: string, variantId: number) => {
  const normalized = name.trim().slice(0, MAIB_MAX_ITEM_NAME_LENGTH);
  return normalized || `Produs ${variantId}`;
};

const isActivePaymentStatus = (
  status: InternalPaymentStatus | string | null | undefined,
): status is InternalPaymentStatus =>
  typeof status === "string" && activePaymentStatuses.includes(status as InternalPaymentStatus);

const buildPaymentConfirmationEventKey = (paymentId: number) =>
  `payment_confirmation_email:${paymentId}:paid`;

const loadOrderLines = async (orderId: number): Promise<CheckoutOrderLine[]> => {
  const rows = await db
    .select({
      id: itemeComanda.id,
      name: itemeComanda.numeProdusSnapshot,
      quantity: itemeComanda.cantitate,
      unitPrice: itemeComanda.pretUnitar,
      imageUrl: imaginiProduse.url,
    })
    .from(itemeComanda)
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
    const quantity = Number(row.quantity);

    return {
      name: row.name,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
      imageUrl: row.imageUrl,
    };
  }).filter((row): row is CheckoutOrderLine => row !== null);
};

const resolveAppBaseUrl = async () => {
  const explicit =
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  throw new Error(
    "Configurația publică a checkout-ului MAIB lipsește. Setează APP_URL la origin-ul public folosit pentru callbackUrl, okUrl și failUrl.",
  );
};

const getOrCreateCartIdTx = async (tx: DbTransaction, checkoutOwnerId: string) => {
  const [existing] = await tx
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, checkoutOwnerId))
    .limit(1);

  if (existing) {
    return existing.id;
  }

  const [created] = await tx
    .insert(cosuri)
    .values({ userId: checkoutOwnerId })
    .onConflictDoNothing()
    .returning({ id: cosuri.id });

  if (created) {
    return created.id;
  }

  const [retried] = await tx
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, checkoutOwnerId))
    .limit(1);

  if (!retried) {
    throw new Error("Nu am putut reconstitui coșul.");
  }

  return retried.id;
};

const loadCartItemsForCheckoutTx = async (
  tx: DbTransaction,
  checkoutOwnerId: string,
): Promise<CheckoutCartItem[]> => {
  const [cartRow] = await tx
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, checkoutOwnerId))
    .limit(1);

  if (!cartRow) {
    return [];
  }

  const itemRows = await tx
    .select({
      variantId: itemeCos.variantaProdusId,
      quantity: itemeCos.cantitate,
      productName: varianteProduse.nume,
      productSlug: varianteProduse.slug,
      sku: varianteProduse.sku,
    })
    .from(itemeCos)
    .innerJoin(varianteProduse, eq(varianteProduse.id, itemeCos.variantaProdusId))
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        eq(itemeCos.cosId, cartRow.id),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    );

  if (itemRows.length === 0) {
    return [];
  }

  const variantIds = itemRows.map((row) => row.variantId);
  const [priceRows, imageRows] = await Promise.all([
    tx
      .select({
        variantId: preturi.variantaProdusId,
        tip: preturi.tip,
        valoare: preturi.valoare,
        validDin: preturi.validDin,
        validPana: preturi.validPana,
        createdAt: preturi.createdAt,
      })
      .from(preturi)
      .where(inArray(preturi.variantaProdusId, variantIds)),
    tx
      .select({
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, variantIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
  ]);

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((row) => {
    const bucket = pricesByVariant.get(row.variantId) ?? [];
    bucket.push(row);
    pricesByVariant.set(row.variantId, bucket);
  });

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((row) => {
    if (!imageByVariant.has(row.variantId)) {
      imageByVariant.set(row.variantId, row.url);
    }
  });

  return itemRows.map((row) => {
    const unitPrice = getActivePriceValue(pricesByVariant.get(row.variantId) ?? []);
    return {
      variantId: row.variantId,
      productName: row.productName,
      productSlug: row.productSlug,
      quantity: Math.max(1, row.quantity),
      unitPrice,
      lineTotal: unitPrice * Math.max(1, row.quantity),
      sku: row.sku,
      image: imageByVariant.get(row.variantId) ?? null,
    };
  });
};

const loadQuickCheckoutItemTx = async (
  tx: DbTransaction,
  variantId: number,
  quantity: number,
): Promise<QuickCheckoutItem | null> => {
  const [variantRow] = await tx
    .select({
      variantId: varianteProduse.id,
      productName: varianteProduse.nume,
      productSlug: varianteProduse.slug,
      sku: varianteProduse.sku,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        eq(varianteProduse.id, variantId),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    )
    .limit(1);

  if (!variantRow) {
    return null;
  }

  const [priceRows, imageRows, stockRows] = await Promise.all([
    tx
      .select({
        tip: preturi.tip,
        valoare: preturi.valoare,
        validDin: preturi.validDin,
        validPana: preturi.validPana,
        createdAt: preturi.createdAt,
      })
      .from(preturi)
      .where(eq(preturi.variantaProdusId, variantId)),
    tx
      .select({
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(eq(imaginiProduse.variantaProdusId, variantId))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt))
      .limit(1),
    tx
      .select({
        stock: administrareStock.stocActual,
      })
      .from(administrareStock)
      .where(eq(administrareStock.variantaProdusId, variantId))
      .orderBy(desc(administrareStock.createdAt))
      .limit(1),
  ]);

  const unitPrice = getActivePriceValue(priceRows);
  const normalizedQuantity = Math.max(1, quantity);
  const availableStock = stockRows[0]?.stock ?? 0;

  if (unitPrice <= 0 || availableStock < normalizedQuantity) {
    return null;
  }

  return {
    variantId: variantRow.variantId,
    productName: variantRow.productName,
    productSlug: variantRow.productSlug,
    quantity: normalizedQuantity,
    unitPrice,
    lineTotal: Number((unitPrice * normalizedQuantity).toFixed(2)),
    sku: variantRow.sku,
    image: imageRows[0]?.url ?? null,
  };
};

const reserveStockForOrderTx = async (
  tx: DbTransaction,
  orderId: number,
  orderPublicId: string,
  items: CheckoutCartItem[],
) => {
  const currentStockByVariant = new Map<number, number>();

  for (const item of items) {
    await tx.execute(
      sql`select ${varianteProduse.id} from ${varianteProduse} where ${varianteProduse.id} = ${item.variantId} for update`,
    );

    const [latestStock] = await tx
      .select({ stocActual: administrareStock.stocActual })
      .from(administrareStock)
      .where(eq(administrareStock.variantaProdusId, item.variantId))
      .orderBy(desc(administrareStock.createdAt))
      .limit(1);

    const currentStock = latestStock?.stocActual ?? 0;
    if (currentStock < item.quantity) {
      throw new Error(`Stoc insuficient pentru ${item.productName}.`);
    }

    currentStockByVariant.set(item.variantId, currentStock);
  }

  for (const item of items) {
    const current = currentStockByVariant.get(item.variantId) ?? 0;
    const next = current - item.quantity;
    await tx.insert(administrareStock).values({
      variantaProdusId: item.variantId,
      comandaId: orderId,
      delta: -item.quantity,
      motiv: "comanda",
      stocActual: next,
      nota: `Rezervare checkout MAIB pentru comanda ${orderPublicId}`,
    });
  }
};

const releaseReservedStockTx = async (
  tx: DbTransaction,
  orderId: number,
  orderPublicId: string,
  items: Array<{ variantaProdusId: number; cantitate: number; numeProdusSnapshot: string }>,
) => {
  for (const item of items) {
    await tx.execute(
      sql`select ${varianteProduse.id} from ${varianteProduse} where ${varianteProduse.id} = ${item.variantaProdusId} for update`,
    );

    const [latestStock] = await tx
      .select({ stocActual: administrareStock.stocActual })
      .from(administrareStock)
      .where(eq(administrareStock.variantaProdusId, item.variantaProdusId))
      .orderBy(desc(administrareStock.createdAt))
      .limit(1);

    const currentStock = latestStock?.stocActual ?? 0;
    const next = currentStock + item.cantitate;

    await tx.insert(administrareStock).values({
      variantaProdusId: item.variantaProdusId,
      comandaId: orderId,
      delta: item.cantitate,
      motiv: "retur",
      stocActual: next,
      nota: `Eliberare rezervare pentru comanda ${orderPublicId}`,
    });
  }
};

const clearCartTx = async (tx: DbTransaction, checkoutOwnerId: string) => {
  const [cartRow] = await tx
    .select({ id: cosuri.id })
    .from(cosuri)
    .where(eq(cosuri.userId, checkoutOwnerId))
    .limit(1);

  if (!cartRow) {
    return;
  }

  await tx.delete(itemeCos).where(eq(itemeCos.cosId, cartRow.id));
  await tx
    .update(cosuri)
    .set({ updatedAt: sql`now()` })
    .where(eq(cosuri.id, cartRow.id));
};

const restoreCartFromOrderTx = async (
  tx: DbTransaction,
  checkoutOwnerId: string,
  items: Array<{ variantaProdusId: number; cantitate: number }>,
) => {
  const cartId = await getOrCreateCartIdTx(tx, checkoutOwnerId);

  for (const item of items) {
    const [existing] = await tx
      .select({ id: itemeCos.id, quantity: itemeCos.cantitate })
      .from(itemeCos)
      .where(
        and(
          eq(itemeCos.cosId, cartId),
          eq(itemeCos.variantaProdusId, item.variantaProdusId),
        ),
      )
      .limit(1);

    if (existing) {
      await tx
        .update(itemeCos)
        .set({ cantitate: Math.max(existing.quantity, item.cantitate) })
        .where(eq(itemeCos.id, existing.id));
      continue;
    }

    await tx.insert(itemeCos).values({
      cosId: cartId,
      variantaProdusId: item.variantaProdusId,
      cantitate: item.cantitate,
    });
  }

  await tx
    .update(cosuri)
    .set({ updatedAt: sql`now()` })
    .where(eq(cosuri.id, cartId));
};

const createSnapshotAddressTx = async (
  tx: DbTransaction,
  args: {
    authUserId: string | null;
    input: z.infer<typeof checkoutInputSchema>;
    sourceAddressId?: number;
  },
) => {
  const now = new Date().toISOString();
  const userId = args.authUserId?.trim() || null;

  if (args.input.addressMode === "saved" && userId && args.input.savedAddressId) {
    const [sourceAddress] = await tx
      .select({
        id: adrese.id,
        label: adrese.label,
        numeDestinatar: adrese.numeDestinatar,
        telefon: adrese.telefon,
        oras: adrese.oras,
        strada: adrese.strada,
        regiune: adrese.regiune,
        codPostal: adrese.codPostal,
        tara: adrese.tara,
      })
      .from(adrese)
      .where(
        and(
          eq(adrese.id, args.input.savedAddressId),
          eq(adrese.userId, userId),
          eq(adrese.tip, "user"),
        ),
      )
      .limit(1);

    if (!sourceAddress) {
      throw new Error("Adresa selectată nu mai este disponibilă.");
    }

    const [snapshot] = await tx
      .insert(adrese)
      .values({
        userId,
        tip: "snapshot",
        label: sourceAddress.label,
        numeDestinatar: sourceAddress.numeDestinatar ?? args.input.clientName,
        telefon: sourceAddress.telefon ?? args.input.phone,
        oras: sourceAddress.oras,
        strada: sourceAddress.strada,
        regiune: sourceAddress.regiune,
        codPostal: sourceAddress.codPostal,
        tara: sourceAddress.tara ?? "MD",
        sursaAdresaId: sourceAddress.id,
        lockedAt: now,
      })
      .returning({ id: adrese.id });

    return snapshot.id;
  }

  let sourceAddressId = args.sourceAddressId ?? null;
  if (userId && args.input.saveAddress) {
    const [existingAddress] = await tx
      .select({ id: adrese.id })
      .from(adrese)
      .where(and(eq(adrese.userId, userId), eq(adrese.tip, "user")))
      .orderBy(desc(adrese.esteDefault), desc(adrese.createdAt))
      .limit(1);

    const [savedAddress] = await tx
      .insert(adrese)
      .values({
        userId,
        tip: "user",
        label: "Checkout",
        numeDestinatar: args.input.clientName,
        telefon: args.input.phone,
        oras: args.input.oras.trim(),
        strada: args.input.strada.trim(),
        regiune: normalizeNullable(args.input.regiune),
        codPostal: normalizeNullable(args.input.codPostal),
        tara: args.input.tara.trim() || "MD",
        esteDefault: !existingAddress,
      })
      .returning({ id: adrese.id });

    sourceAddressId = savedAddress.id;
  }

  const [snapshot] = await tx
    .insert(adrese)
    .values({
      userId,
      tip: "snapshot",
      label: sourceAddressId ? "Checkout" : null,
      numeDestinatar: args.input.clientName,
      telefon: args.input.phone,
      oras: args.input.oras.trim(),
      strada: args.input.strada.trim(),
      regiune: normalizeNullable(args.input.regiune),
      codPostal: normalizeNullable(args.input.codPostal),
      tara: args.input.tara.trim() || "MD",
      sursaAdresaId: sourceAddressId,
      lockedAt: now,
    })
    .returning({ id: adrese.id });

  return snapshot.id;
};

const loadCheckoutAddresses = async (authUserId: string | null): Promise<CheckoutAddress[]> => {
  if (!authUserId) return [];

  return db
    .select({
      id: adrese.id,
      label: adrese.label,
      numeDestinatar: adrese.numeDestinatar,
      telefon: adrese.telefon,
      oras: adrese.oras,
      strada: adrese.strada,
      regiune: adrese.regiune,
      codPostal: adrese.codPostal,
      tara: adrese.tara,
      esteDefault: adrese.esteDefault,
    })
    .from(adrese)
    .where(and(eq(adrese.userId, authUserId), eq(adrese.tip, "user")))
    .orderBy(desc(adrese.esteDefault), desc(adrese.createdAt));
};

const mapPaymentSummary = (row: {
  paymentId: number;
  orderId: number;
  orderPublicId: string | null;
  provider: string | null;
  method: string | null;
  payUrl: string | null;
  providerPayId: string | null;
  status: string | null;
  gatewayStatus: string | null;
  total: string | null;
  currency: string | null;
  createdAt: string | null;
  expiresAt: string | null;
} | null | undefined): ActivePaymentSummary | null =>
  row
    ? {
        paymentId: row.paymentId,
        orderId: row.orderId,
        orderPublicId: row.orderPublicId,
        provider: row.provider,
        method: row.method,
        payUrl: sanitizeStoredMaibPayUrl(row.payUrl),
        providerPayId: row.providerPayId,
        status: (row.status ?? "suspecta") as InternalPaymentStatus,
        gatewayStatus: row.gatewayStatus,
        total: row.total ? String(row.total) : null,
        currency: row.currency,
        createdAt: row.createdAt,
        expiresAt: row.expiresAt,
      }
    : null;

const loadPaymentSummaryById = async (paymentId: number): Promise<ActivePaymentSummary | null> => {
  const [row] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      provider: plati.provider,
      method: plati.metoda,
      payUrl: plati.payUrl,
      providerPayId: plati.providerPayId,
      status: plati.status,
      gatewayStatus: plati.gatewayStatus,
      total: plati.valoare,
      currency: plati.currency,
      createdAt: plati.createdAt,
      expiresAt: plati.expiresAt,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(eq(plati.id, paymentId))
    .limit(1);

  return mapPaymentSummary(row);
};

const loadActivePaymentSummary = async (
  checkoutOwnerId: string,
): Promise<ActivePaymentSummary | null> => {
  const [row] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      provider: plati.provider,
      method: plati.metoda,
      payUrl: plati.payUrl,
      providerPayId: plati.providerPayId,
      status: plati.status,
      gatewayStatus: plati.gatewayStatus,
      total: plati.valoare,
      currency: plati.currency,
      createdAt: plati.createdAt,
      expiresAt: plati.expiresAt,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(
      and(
        eq(comenzi.checkoutOwnerId, checkoutOwnerId),
        eq(plati.metoda, "maib_ecomm_card"),
        inArray(plati.status, activePaymentStatuses),
      ),
    )
    .orderBy(desc(plati.createdAt))
    .limit(1);

  return mapPaymentSummary(row);
};

const loadActivePaymentSummaryTx = async (
  tx: DbTransaction,
  checkoutOwnerId: string,
): Promise<ActivePaymentSummary | null> => {
  const [row] = await tx
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      provider: plati.provider,
      method: plati.metoda,
      payUrl: plati.payUrl,
      providerPayId: plati.providerPayId,
      status: plati.status,
      gatewayStatus: plati.gatewayStatus,
      total: plati.valoare,
      currency: plati.currency,
      createdAt: plati.createdAt,
      expiresAt: plati.expiresAt,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(
      and(
        eq(comenzi.checkoutOwnerId, checkoutOwnerId),
        eq(plati.metoda, "maib_ecomm_card"),
        inArray(plati.status, activePaymentStatuses),
      ),
    )
    .orderBy(desc(plati.createdAt))
    .limit(1);

  return mapPaymentSummary(row);
};

const isExpired = (value?: string | null) => {
  if (!value) return false;
  const expiresAt = new Date(value).getTime();
  return Number.isFinite(expiresAt) && expiresAt <= Date.now();
};

const loadOrderPaymentDetails = async (paymentId: number) => {
  const [row] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      checkoutOwnerId: comenzi.checkoutOwnerId,
      orderStatus: comenzi.status,
      paymentStatus: plati.status,
      providerPayId: plati.providerPayId,
      providerOrderId: plati.providerOrderId,
      amount: plati.valoare,
      currency: plati.currency,
      gatewayStatus: plati.gatewayStatus,
      payUrl: plati.payUrl,
      expiresAt: plati.expiresAt,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(eq(plati.id, paymentId))
    .limit(1);

  return row ?? null;
};

const loadOrderItemsForProcessingTx = async (tx: DbTransaction, orderId: number) =>
  tx
    .select({
      variantaProdusId: itemeComanda.variantaProdusId,
      cantitate: itemeComanda.cantitate,
      numeProdusSnapshot: itemeComanda.numeProdusSnapshot,
    })
    .from(itemeComanda)
    .where(eq(itemeComanda.comandaId, orderId));

const lockGatewayPaymentRowsTx = async (tx: DbTransaction, args: {
  paymentId: number;
  orderId: number;
}) => {
  await tx.execute(
    sql`select ${comenzi.id} from ${comenzi} where ${comenzi.id} = ${args.orderId} for update`,
  );
  await tx.execute(
    sql`select ${plati.id} from ${plati} where ${plati.id} = ${args.paymentId} for update`,
  );

  const [row] = await tx
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      checkoutOwnerId: comenzi.checkoutOwnerId,
      orderStatus: comenzi.status,
      paymentStatus: plati.status,
      expectedAmount: plati.valoare,
      expectedCurrency: plati.currency,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(eq(plati.id, args.paymentId))
    .limit(1);

  return row ?? null;
};

const loadLockedOrderSummaryTx = async (tx: DbTransaction, orderId: number) => {
  const [order] = await tx
    .select({
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      checkoutOwnerId: comenzi.checkoutOwnerId,
      orderStatus: comenzi.status,
    })
    .from(comenzi)
    .where(eq(comenzi.id, orderId))
    .limit(1);

  if (!order) {
    return null;
  }

  await tx.execute(
    sql`select ${comenzi.id} from ${comenzi} where ${comenzi.id} = ${orderId} for update`,
  );

  return order;
};

const loadLatestOrderPaymentTx = async (tx: DbTransaction, orderId: number) => {
  const [payment] = await tx
    .select({
      paymentId: plati.id,
    })
    .from(plati)
    .where(eq(plati.comandaId, orderId))
    .orderBy(desc(plati.createdAt), desc(plati.id))
    .limit(1);

  return payment ?? null;
};

const cancelOrderAndPaymentTx = async (tx: DbTransaction, args: {
  orderId: number;
  paymentId?: number | null;
  restoreCart?: boolean;
  nextStatus: "anulata" | "esuat" | "expirata";
  gatewayStatus: string;
  gatewayStatusCode?: string | null;
  gatewayStatusMessage?: string | null;
  source?: "callback" | "sync" | "local" | "admin";
  rejectCompletedPayment?: boolean;
}) => {
  const lockedOrder = await loadLockedOrderSummaryTx(tx, args.orderId);
  if (!lockedOrder) {
    throw new Error("Comanda nu a mai fost gasita.");
  }

  const latestPayment = args.paymentId
    ? { paymentId: args.paymentId }
    : await loadLatestOrderPaymentTx(tx, args.orderId);

  if (!latestPayment) {
    const orderItems = await loadOrderItemsForProcessingTx(tx, args.orderId);

    if (lockedOrder.orderStatus !== "anulata") {
      await releaseReservedStockTx(
        tx,
        args.orderId,
        lockedOrder.orderPublicId ?? String(args.orderId),
        orderItems,
      );
      await tx
        .update(comenzi)
        .set({ status: "anulata" })
        .where(eq(comenzi.id, args.orderId));
    }

    return {
      orderId: args.orderId,
      paymentId: null,
      orderPublicId: lockedOrder.orderPublicId,
      orderStatus: "anulata" as const,
      paymentStatus: null,
      stockReleased: lockedOrder.orderStatus !== "anulata",
    };
  }

  const lockedPayment = await lockGatewayPaymentRowsTx(tx, {
    paymentId: latestPayment.paymentId,
    orderId: args.orderId,
  });
  if (!lockedPayment) {
    throw new Error("Plata nu a mai fost gasita.");
  }

  const currentStatus = lockedPayment.paymentStatus as InternalPaymentStatus;
  if (completedPaymentStatuses.includes(currentStatus)) {
    if (args.rejectCompletedPayment) {
      throw new Error(
        "Comanda are deja o plata finalizata. Proceseaza refund-ul inainte de anulare.",
      );
    }

    await tx
      .update(plati)
      .set({
        gatewayStatus: args.gatewayStatus,
        gatewayStatusCode: args.gatewayStatusCode ?? null,
        gatewayStatusMessage: args.gatewayStatusMessage ?? null,
        lastCallbackAt:
          args.source === "callback" ? sql`now()` : plati.lastCallbackAt,
        lastSyncedAt: args.source === "sync" ? sql`now()` : plati.lastSyncedAt,
      })
      .where(eq(plati.id, latestPayment.paymentId));

    return {
      orderId: args.orderId,
      paymentId: latestPayment.paymentId,
      orderPublicId: lockedPayment.orderPublicId,
      orderStatus: lockedPayment.orderStatus,
      paymentStatus: currentStatus,
      stockReleased: false,
    };
  }

  const orderItems = await loadOrderItemsForProcessingTx(tx, args.orderId);
  const shouldReleaseStock = !terminalUnpaidPaymentStatuses.includes(currentStatus);

  if (shouldReleaseStock) {
    await releaseReservedStockTx(
      tx,
      args.orderId,
      lockedPayment.orderPublicId ?? String(args.orderId),
      orderItems,
    );

    if (args.restoreCart !== false && lockedPayment.checkoutOwnerId) {
      await restoreCartFromOrderTx(tx, lockedPayment.checkoutOwnerId, orderItems);
    }
  }

  await tx
    .update(comenzi)
    .set({ status: "anulata" })
    .where(eq(comenzi.id, args.orderId));

  await tx
    .update(plati)
    .set({
      status: args.nextStatus,
      gatewayStatus: args.gatewayStatus,
      gatewayStatusCode: args.gatewayStatusCode ?? null,
      gatewayStatusMessage: args.gatewayStatusMessage ?? null,
      processedAt: sql`now()`,
      lastCallbackAt: args.source === "callback" ? sql`now()` : plati.lastCallbackAt,
      lastSyncedAt: args.source === "sync" ? sql`now()` : plati.lastSyncedAt,
    })
    .where(eq(plati.id, latestPayment.paymentId));

  return {
    orderId: args.orderId,
    paymentId: latestPayment.paymentId,
    orderPublicId: lockedPayment.orderPublicId,
    orderStatus: "anulata" as const,
    paymentStatus: args.nextStatus,
    stockReleased: shouldReleaseStock,
  };
};

const markPaymentAsCancelledTx = async (tx: DbTransaction, args: {
  paymentId: number;
  orderId: number;
  orderPublicId: string;
  checkoutOwnerId: string | null;
  restoreCart?: boolean;
  nextStatus: "esuat" | "expirata";
  gatewayStatus: string;
  gatewayStatusCode?: string | null;
  gatewayStatusMessage?: string | null;
  source?: "callback" | "sync" | "local";
}) => {
  await cancelOrderAndPaymentTx(tx, {
    orderId: args.orderId,
    paymentId: args.paymentId,
    restoreCart: args.restoreCart,
    nextStatus: args.nextStatus,
    gatewayStatus: args.gatewayStatus,
    gatewayStatusCode: args.gatewayStatusCode ?? null,
    gatewayStatusMessage: args.gatewayStatusMessage ?? null,
    source: args.source,
  });
};

export const cancelOrderReservationForAdmin = async (args: { orderId: number }) =>
  db.transaction(async (tx) =>
    cancelOrderAndPaymentTx(tx, {
      orderId: args.orderId,
      nextStatus: "anulata",
      gatewayStatus: "cancelled_by_admin",
      gatewayStatusMessage: "Comanda a fost anulata din administrare.",
      source: "admin",
      restoreCart: false,
      rejectCompletedPayment: true,
    }),
  );

type PendingCreatedPayment = {
  orderId: number;
  orderPublicId: string;
  paymentId: number;
  clientIp: string;
  amount: number;
  customerEmail: string;
  checkoutItems: CheckoutCartItem[];
  callbackUrl: string;
  okUrl: string;
  failUrl: string;
  clientName: string;
  phone: string;
  checkoutOwnerId: string;
  clearCartOnSuccess: boolean;
  restoreCartOnFailure: boolean;
};

const cancelFailedPaymentInitialization = async (
  created: PendingCreatedPayment,
  error: unknown,
) => {
  await db.transaction(async (tx) => {
    await markPaymentAsCancelledTx(tx, {
      paymentId: created.paymentId,
      orderId: created.orderId,
      orderPublicId: created.orderPublicId,
      checkoutOwnerId: created.restoreCartOnFailure ? created.checkoutOwnerId : null,
      restoreCart: created.restoreCartOnFailure,
      nextStatus: "esuat",
      gatewayStatus: "FAILED",
      gatewayStatusCode: error instanceof MaibApiError ? error.maibErrorCode ?? null : null,
      gatewayStatusMessage:
        error instanceof Error
          ? error.message
          : "Inițierea plății nu a putut fi confirmată.",
      source: "local",
    });

    await tx
      .update(plati)
      .set({
        status: "esuat",
        gatewayStatus: "FAILED",
        gatewayStatusCode: error instanceof MaibApiError ? error.maibErrorCode ?? null : null,
        gatewayStatusMessage:
          error instanceof Error
            ? error.message
            : "Inițierea plății nu a putut fi confirmată.",
        raspunsRaw: serializeMaibPayloadForStorage(
          error instanceof MaibApiError
            ? error.details ?? { message: error.message }
            : { message: String(error) },
        ),
        processedAt: sql`now()`,
      })
      .where(eq(plati.id, created.paymentId));
  });
};

const initiateCheckoutPayment = async (created: PendingCreatedPayment) => {
  try {
    const paymentInit = await createMaibDirectPayment({
      clientIp: created.clientIp,
      amount: created.amount,
      currency: "MDL",
      language: "ro",
      description: `Comanda ${created.orderPublicId}`,
      clientName: created.clientName,
      email: created.customerEmail,
      phone: created.phone,
      orderId: created.orderPublicId,
      delivery: 0,
      items: buildMaibCheckoutItems(created.checkoutItems),
      callbackUrl: created.callbackUrl,
      okUrl: created.okUrl,
      failUrl: created.failUrl,
    });
    assertAllowedMaibPayUrl(paymentInit.payUrl);

    await db.transaction(async (tx) => {
      await tx
        .update(plati)
        .set({
          providerPayId: paymentInit.payId,
          providerOrderId: paymentInit.orderId ?? created.orderPublicId,
          status: "in_asteptare",
          payUrl: paymentInit.payUrl,
          raspunsRaw: serializeMaibPayloadForStorage(paymentInit),
        })
        .where(eq(plati.id, created.paymentId));

      if (created.clearCartOnSuccess) {
        await clearCartTx(tx, created.checkoutOwnerId);
      }
    });

    return {
      mode: "redirect" as const,
      redirectUrl: paymentInit.payUrl,
      payUrl: paymentInit.payUrl,
      paymentId: created.paymentId,
      orderPublicId: created.orderPublicId,
      reused: false,
    };
  } catch (error) {
    await cancelFailedPaymentInitialization(created, error);
    throw error;
  }
};

type ProcessGatewayUpdateInput = {
  providerPayId: string;
  providerOrderId?: string | null;
  amount: number;
  currency: string;
  gatewayStatus: string;
  gatewayStatusCode?: string | null;
  gatewayStatusMessage?: string | null;
  threeDs?: string | null;
  rrn?: string | null;
  approval?: string | null;
  cardNumberMasked?: string | null;
  rawPayload: string;
  callbackSignature?: string | null;
  sourceIp?: string | null;
  source: "callback" | "sync";
  signatureValid: boolean;
  eventKey?: string | null;
};

type ProcessGatewayUpdateOutcome = {
  paymentId: number | null;
  orderPublicId: string | null;
  status: InternalPaymentStatus;
  note: MaibGatewayUpdateNote;
};

const updateGatewayEventOutcomeTx = async (tx: DbTransaction, args: {
  eventKey?: string | null;
  paymentId?: number | null;
  providerPayId: string;
  signatureValid: boolean;
  sourceIp?: string | null;
  payload: string;
  processingNote: MaibGatewayUpdateNote;
}) => {
  if (!args.eventKey) {
    return;
  }

  await tx
    .update(evenimentePlata)
    .set({
      ...(typeof args.paymentId === "number" ? { plataId: args.paymentId } : {}),
      providerPayId: args.providerPayId,
      signatureValida: args.signatureValid,
      sourceIp: args.sourceIp ?? null,
      payload: args.payload,
      processingNote: args.processingNote,
      processedAt: sql`now()`,
    })
    .where(eq(evenimentePlata.eventKey, args.eventKey));
};

const processGatewayUpdate = async (input: ProcessGatewayUpdateInput) => {
  return db.transaction(async (tx) => {
    const storedPayload = serializeMaibPayloadForStorage(input.rawPayload);
    const finalizeOutcome = async (
      outcome: ProcessGatewayUpdateOutcome,
    ): Promise<ProcessGatewayUpdateOutcome> => {
      await updateGatewayEventOutcomeTx(tx, {
        eventKey: input.eventKey,
        paymentId: outcome.paymentId,
        providerPayId: input.providerPayId,
        signatureValid: input.signatureValid,
        sourceIp: input.sourceIp ?? null,
        payload: storedPayload,
        processingNote: outcome.note,
      });

      return outcome;
    };
    const paymentSelect = {
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      checkoutOwnerId: comenzi.checkoutOwnerId,
      orderStatus: comenzi.status,
      paymentStatus: plati.status,
      expectedAmount: plati.valoare,
      expectedCurrency: plati.currency,
      storedProviderPayId: plati.providerPayId,
    };

    const [paymentByPayId] = await tx
      .select(paymentSelect)
      .from(plati)
      .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
      .where(eq(plati.providerPayId, input.providerPayId))
      .orderBy(desc(plati.createdAt))
      .limit(1);

    let paymentRow = paymentByPayId ?? null;
    let conflictingPaymentRow: (typeof paymentByPayId) | null = null;

    if (!paymentRow && input.providerOrderId) {
      const [paymentByOrderId] = await tx
        .select(paymentSelect)
        .from(plati)
        .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
        .where(eq(comenzi.publicId, input.providerOrderId))
        .orderBy(desc(plati.createdAt))
        .limit(1);

      if (
        paymentByOrderId?.storedProviderPayId &&
        paymentByOrderId.storedProviderPayId !== input.providerPayId
      ) {
        conflictingPaymentRow = paymentByOrderId;
      } else if (paymentByOrderId) {
        paymentRow = paymentByOrderId;
      }
    }

    const eventTargetPayment = paymentRow ?? conflictingPaymentRow;
    if (!paymentRow) {
      if (conflictingPaymentRow && input.eventKey) {
        await tx
          .insert(evenimentePlata)
          .values({
            plataId: conflictingPaymentRow.paymentId,
            provider: "maib",
            eventType: input.source,
            eventKey: input.eventKey,
            providerPayId: input.providerPayId,
            signatureValida: input.signatureValid,
            sourceIp: input.sourceIp ?? null,
            payload: storedPayload,
            processingNote: "provider_pay_id_conflict",
            processedAt: sql`now()`,
          })
          .onConflictDoNothing();
      }

      if (conflictingPaymentRow) {
        return finalizeOutcome({
          paymentId: conflictingPaymentRow.paymentId,
          orderPublicId: conflictingPaymentRow.orderPublicId,
          status: "suspecta" as InternalPaymentStatus,
          note: "provider_pay_id_conflict",
        });
      }

      if (input.eventKey) {
        await tx
          .insert(evenimentePlata)
          .values({
            provider: "maib",
            eventType: input.source,
            eventKey: input.eventKey,
            providerPayId: input.providerPayId,
            signatureValida: input.signatureValid,
            sourceIp: input.sourceIp ?? null,
            payload: storedPayload,
            processingNote: "payment_not_found",
            processedAt: sql`now()`,
          })
          .onConflictDoNothing();
      }
      return finalizeOutcome({
        paymentId: null,
        orderPublicId: input.providerOrderId ?? null,
        status: "suspecta" as InternalPaymentStatus,
        note: "payment_not_found",
      });
    }

    if (input.eventKey) {
      const insertedEvent = await tx
        .insert(evenimentePlata)
        .values({
          plataId: eventTargetPayment?.paymentId,
          provider: "maib",
          eventType: input.source,
          eventKey: input.eventKey,
          providerPayId: input.providerPayId,
          signatureValida: input.signatureValid,
          sourceIp: input.sourceIp ?? null,
          payload: storedPayload,
          processedAt: sql`now()`,
        })
        .onConflictDoNothing()
        .returning({ id: evenimentePlata.id });

      if (!insertedEvent[0]) {
        const [existingEvent] = await tx
          .select({
            id: evenimentePlata.id,
            processingNote: evenimentePlata.processingNote,
          })
          .from(evenimentePlata)
          .where(eq(evenimentePlata.eventKey, input.eventKey))
          .limit(1);

        if (!existingEvent || !isRetryableMaibEventProcessingNote(existingEvent.processingNote)) {
          return {
            paymentId: paymentRow.paymentId,
            orderPublicId: paymentRow.orderPublicId,
            status: paymentRow.paymentStatus as InternalPaymentStatus,
            note: "duplicate_event",
          };
        }

        await tx
          .update(evenimentePlata)
          .set({
            plataId: paymentRow.paymentId,
            providerPayId: input.providerPayId,
            signatureValida: input.signatureValid,
            sourceIp: input.sourceIp ?? null,
            payload: storedPayload,
            processedAt: sql`now()`,
          })
          .where(eq(evenimentePlata.id, existingEvent.id));
      }
    }

    const lockedPaymentRow = await lockGatewayPaymentRowsTx(tx, {
      paymentId: paymentRow.paymentId,
      orderId: paymentRow.orderId,
    });

    if (!lockedPaymentRow) {
      return finalizeOutcome({
        paymentId: null,
        orderPublicId: input.providerOrderId ?? paymentRow.orderPublicId ?? null,
        status: "suspecta" as InternalPaymentStatus,
        note: "payment_not_found",
      });
    }

    const expectedAmount = parseNumeric(lockedPaymentRow.expectedAmount);
    const paymentMatch = assessMaibPaymentMatch({
      expectedAmount,
      expectedCurrency: lockedPaymentRow.expectedCurrency,
      expectedOrderId: lockedPaymentRow.orderPublicId,
      receivedAmount: input.amount,
      receivedCurrency: input.currency,
      receivedOrderId: input.providerOrderId,
    });

    const nextStatus = mapMaibStatusToInternalStatus(input.gatewayStatus);
    const currentStatus = lockedPaymentRow.paymentStatus as InternalPaymentStatus;

    const baseUpdate = {
      providerPayId: input.providerPayId,
      providerOrderId: input.providerOrderId ?? lockedPaymentRow.orderPublicId ?? null,
      providerAmountReported: input.amount.toFixed(2),
      providerCurrencyReported: input.currency,
      gatewayStatus: input.gatewayStatus,
      gatewayStatusCode: input.gatewayStatusCode ?? null,
      gatewayStatusMessage: input.gatewayStatusMessage ?? null,
      threeDs: input.threeDs ?? null,
      rrn: input.rrn ?? null,
      approval: input.approval ?? null,
      cardNumberMasked: input.cardNumberMasked ?? null,
      callbackSignature: input.callbackSignature
        ? hashMaibSignatureForStorage(input.callbackSignature)
        : plati.callbackSignature,
      signatureVerifiedAt: input.signatureValid ? sql`now()` : plati.signatureVerifiedAt,
      lastCallbackAt: input.source === "callback" ? sql`now()` : plati.lastCallbackAt,
      lastSyncedAt: input.source === "sync" ? sql`now()` : plati.lastSyncedAt,
      raspunsRaw: storedPayload,
    } as const;

    if (paymentMatch.shouldFlagMismatch) {
      await tx
        .update(plati)
        .set({
          ...baseUpdate,
          status: "suspecta",
          processedAt: sql`now()`,
          gatewayStatusMessage:
            input.gatewayStatusMessage ??
            "Datele MAIB nu corespund cu suma, moneda sau comanda așteptată.",
        })
        .where(eq(plati.id, lockedPaymentRow.paymentId));

      return finalizeOutcome({
        paymentId: lockedPaymentRow.paymentId,
        orderPublicId: lockedPaymentRow.orderPublicId,
        status: "suspecta" as InternalPaymentStatus,
        note: "mismatch",
      });
    }

    if (
      lockedPaymentRow.orderStatus === "anulata" &&
      nextStatus === "reusita"
    ) {
      await tx
        .update(plati)
        .set({
          ...baseUpdate,
          status: "suspecta",
          processedAt: sql`now()`,
          gatewayStatusMessage:
            input.gatewayStatusMessage ??
            "Plata a fost confirmată după ce comanda fusese deja anulată.",
        })
        .where(eq(plati.id, lockedPaymentRow.paymentId));

      return finalizeOutcome({
        paymentId: lockedPaymentRow.paymentId,
        orderPublicId: lockedPaymentRow.orderPublicId,
        status: "suspecta" as InternalPaymentStatus,
        note: "terminal_conflict",
      });
    }

    if (
      shouldIgnoreMaibStatusRegression({
        currentStatus,
        nextStatus,
      })
    ) {
      await tx
        .update(plati)
        .set(baseUpdate)
        .where(eq(plati.id, lockedPaymentRow.paymentId));
      return finalizeOutcome({
        paymentId: lockedPaymentRow.paymentId,
        orderPublicId: lockedPaymentRow.orderPublicId,
        status: "reusita" as InternalPaymentStatus,
        note: "ignored_regression",
      });
    }

    if (nextStatus === "reusita") {
      await tx
        .update(comenzi)
        .set({ status: "platita" })
        .where(eq(comenzi.id, lockedPaymentRow.orderId));

      await tx
        .update(plati)
        .set({
          ...baseUpdate,
          status: "reusita",
          processedAt: sql`now()`,
        })
        .where(eq(plati.id, lockedPaymentRow.paymentId));

      return finalizeOutcome({
        paymentId: lockedPaymentRow.paymentId,
        orderPublicId: lockedPaymentRow.orderPublicId,
        status: "reusita" as InternalPaymentStatus,
        note: "paid",
      });
    }

    if (nextStatus === "esuat" || nextStatus === "expirata") {
      await markPaymentAsCancelledTx(tx, {
        paymentId: lockedPaymentRow.paymentId,
        orderId: lockedPaymentRow.orderId,
        orderPublicId: lockedPaymentRow.orderPublicId ?? `comanda-${lockedPaymentRow.orderId}`,
        checkoutOwnerId: lockedPaymentRow.checkoutOwnerId,
        nextStatus,
        gatewayStatus: input.gatewayStatus,
        gatewayStatusCode: input.gatewayStatusCode ?? null,
        gatewayStatusMessage: input.gatewayStatusMessage ?? null,
        source: input.source,
      });

      return finalizeOutcome({
        paymentId: lockedPaymentRow.paymentId,
        orderPublicId: lockedPaymentRow.orderPublicId,
        status: nextStatus,
        note: "cancelled",
      });
    }

    await tx
      .update(plati)
      .set({
        ...baseUpdate,
        status: nextStatus,
      })
      .where(eq(plati.id, lockedPaymentRow.paymentId));

    return finalizeOutcome({
      paymentId: lockedPaymentRow.paymentId,
      orderPublicId: lockedPaymentRow.orderPublicId,
      status: nextStatus,
      note: "updated",
    });
  });
};

const cleanupExpiredActivePayment = async (payment: ActivePaymentSummary | null) => {
  const orderPublicId = payment?.orderPublicId;
  if (!payment || !orderPublicId || !isExpired(payment.expiresAt)) {
    return payment;
  }

  if (payment.providerPayId) {
    try {
      await syncMaibPaymentByProviderPayId(payment.providerPayId);
    } catch (error) {
      logMaibOperationalEvent({
        event: "expired_payment_sync_failed",
        severity: "error",
        meta: {
          paymentId: payment.paymentId,
          providerPayId: payment.providerPayId,
          message: error instanceof Error ? error.message : "unknown_error",
        },
      });
      return payment;
    }

    const refreshedPayment = await loadPaymentSummaryById(payment.paymentId);
    return refreshedPayment && isActivePaymentStatus(refreshedPayment.status)
      ? refreshedPayment
      : null;
  }

  await db.transaction(async (tx) => {
    await markPaymentAsCancelledTx(tx, {
      paymentId: payment.paymentId,
      orderId: payment.orderId,
      orderPublicId,
      checkoutOwnerId: (
        await tx
          .select({ checkoutOwnerId: comenzi.checkoutOwnerId })
          .from(comenzi)
          .where(eq(comenzi.id, payment.orderId))
          .limit(1)
      )[0]?.checkoutOwnerId,
      nextStatus: "expirata",
      gatewayStatus: "TIMEOUT",
      gatewayStatusCode: null,
      gatewayStatusMessage: "Session expirat intern după fereastra MAIB.",
      source: "local",
    });
  });

  return null;
};

const purgeStoredPaymentArtifacts = async () => {
  const retentionDays = getMaibPayloadRetentionDays();
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

  await Promise.all([
    db
      .update(plati)
      .set({
        raspunsRaw: null,
        callbackSignature: null,
      })
      .where(
        and(
          sql`${plati.createdAt} < ${cutoff}`,
          or(sql`${plati.raspunsRaw} is not null`, sql`${plati.callbackSignature} is not null`),
        ),
      ),
    db
      .update(evenimentePlata)
      .set({
        payload: RETENTION_REDACTED_EVENT_PAYLOAD,
        sourceIp: null,
      })
      .where(
        and(
          sql`${evenimentePlata.createdAt} < ${cutoff}`,
          sql`${evenimentePlata.payload} <> ${RETENTION_REDACTED_EVENT_PAYLOAD}`,
        ),
      ),
  ]);
};

const extractProviderPayIdFromRawPayload = (rawPayload: string) => {
  try {
    const parsed = JSON.parse(rawPayload) as {
      result?: { payId?: unknown };
    };
    return typeof parsed.result?.payId === "string" ? parsed.result.payId : null;
  } catch {
    return null;
  }
};

const recordRejectedMaibEvent = async (args: {
  rawPayload: string;
  sourceIp?: string | null;
  signatureValid: boolean;
  processingNote:
    | "invalid_content_type"
    | "invalid_json"
    | "invalid_signature"
    | "unauthorized_ip";
}) => {
  await db
    .insert(evenimentePlata)
    .values({
      provider: "maib",
      eventType: "callback",
      eventKey: buildMaibEventKey(args.rawPayload),
      providerPayId: extractProviderPayIdFromRawPayload(args.rawPayload),
      signatureValida: args.signatureValid,
      sourceIp: args.sourceIp ?? null,
      payload: serializeMaibPayloadForStorage(args.rawPayload),
      processingNote: args.processingNote,
      processedAt: sql`now()`,
    })
    .onConflictDoNothing();
};

const claimPaymentConfirmationDispatch = async (args: {
  paymentId: number;
  providerPayId: string | null;
  orderPublicId: string;
}) => {
  const eventKey = buildPaymentConfirmationEventKey(args.paymentId);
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
        eventType: "notification",
        eventKey,
        providerPayId: args.providerPayId,
        signatureValida: true,
        payload: serializeMaibPayloadForStorage({
          type: "payment_confirmation_email",
          paymentId: args.paymentId,
          orderPublicId: args.orderPublicId,
        }),
        processingNote: "payment_confirmation_email_processing",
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

  if (existing?.processingNote === "payment_confirmation_email_sent") {
    return null;
  }

  if (existing?.processingNote === "payment_confirmation_email_processing") {
    return null;
  }

  if (existing?.processingNote === "payment_confirmation_email_failed") {
    const [updated] = await db
      .update(evenimentePlata)
      .set({
        processingNote: "payment_confirmation_email_processing",
        processedAt: sql`now()`,
      })
      .where(
        and(
          eq(evenimentePlata.id, existing.id),
          eq(evenimentePlata.processingNote, "payment_confirmation_email_failed"),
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

const claimAdminOrderNotificationDispatch = async (args: {
  paymentId: number;
  providerPayId: string | null;
  orderPublicId: string;
}) => {
  const eventKey = `admin_order_notification_email:${args.paymentId}:paid`;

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
        eventType: "admin_order_notification_email",
        eventKey,
        providerPayId: args.providerPayId,
        signatureValida: true,
        payload: serializeMaibPayloadForStorage({
          type: "admin_order_notification_email",
          paymentId: args.paymentId,
          orderPublicId: args.orderPublicId,
        }),
        processingNote: "admin_order_notification_email_processing",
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

  if (existing?.processingNote === "admin_order_notification_email_sent") {
    return null;
  }

  if (existing?.processingNote === "admin_order_notification_email_processing") {
    return null;
  }

  if (existing?.processingNote === "admin_order_notification_email_failed") {
    const [updated] = await db
      .update(evenimentePlata)
      .set({
        processingNote: "admin_order_notification_email_processing",
        processedAt: sql`now()`,
      })
      .where(
        and(
          eq(evenimentePlata.id, existing.id),
          eq(evenimentePlata.processingNote, "admin_order_notification_email_failed"),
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

const claimCashOnDeliveryCustomerDispatch = async (args: {
  paymentId: number;
  orderPublicId: string;
}) => {
  const eventKey = `cash_on_delivery_customer_email:${args.paymentId}:created`;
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
        eventType: "notification",
        eventKey,
        signatureValida: true,
        payload: serializeMaibPayloadForStorage({
          type: "cash_on_delivery_customer_email",
          paymentId: args.paymentId,
          orderPublicId: args.orderPublicId,
        }),
        processingNote: "cash_on_delivery_customer_email_processing",
        processedAt: sql`now()`,
      })
      .onConflictDoNothing()
      .returning({ id: evenimentePlata.id });

    if (inserted) {
      return { eventId: inserted.id };
    }
  }

  if (existing?.processingNote === "cash_on_delivery_customer_email_failed") {
    const [updated] = await db
      .update(evenimentePlata)
      .set({
        processingNote: "cash_on_delivery_customer_email_processing",
        processedAt: sql`now()`,
      })
      .where(
        and(
          eq(evenimentePlata.id, existing.id),
          eq(evenimentePlata.processingNote, "cash_on_delivery_customer_email_failed"),
        ),
      )
      .returning({ id: evenimentePlata.id });

    if (updated) {
      return { eventId: updated.id };
    }
  }

  return null;
};

const claimCashOnDeliveryAdminDispatch = async (args: {
  paymentId: number;
  orderPublicId: string;
}) => {
  const eventKey = `cash_on_delivery_admin_email:${args.paymentId}:created`;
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
        eventType: "notification",
        eventKey,
        signatureValida: true,
        payload: serializeMaibPayloadForStorage({
          type: "cash_on_delivery_admin_email",
          paymentId: args.paymentId,
          orderPublicId: args.orderPublicId,
        }),
        processingNote: "cash_on_delivery_admin_email_processing",
        processedAt: sql`now()`,
      })
      .onConflictDoNothing()
      .returning({ id: evenimentePlata.id });

    if (inserted) {
      return { eventId: inserted.id };
    }
  }

  if (existing?.processingNote === "cash_on_delivery_admin_email_failed") {
    const [updated] = await db
      .update(evenimentePlata)
      .set({
        processingNote: "cash_on_delivery_admin_email_processing",
        processedAt: sql`now()`,
      })
      .where(
        and(
          eq(evenimentePlata.id, existing.id),
          eq(evenimentePlata.processingNote, "cash_on_delivery_admin_email_failed"),
        ),
      )
      .returning({ id: evenimentePlata.id });

    if (updated) {
      return { eventId: updated.id };
    }
  }

  return null;
};

const sendPaymentConfirmationEmailIfNeeded = async (paymentId: number) => {
  const [paymentRow] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      providerPayId: plati.providerPayId,
      total: comenzi.total,
      currency: plati.currency,
      paidAt: plati.processedAt,
      guestEmail: comenzi.emailVizitator,
      userId: comenzi.userId,
      phone: comenzi.telefon,
      recipientName: adrese.numeDestinatar,
      city: adrese.oras,
      street: adrese.strada,
      region: adrese.regiune,
      postalCode: adrese.codPostal,
      country: adrese.tara,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .innerJoin(adrese, eq(adrese.id, comenzi.adresaId))
    .where(eq(plati.id, paymentId))
    .limit(1);

  if (!paymentRow?.orderPublicId) {
    return;
  }

  const dispatch = await claimPaymentConfirmationDispatch({
    paymentId: paymentRow.paymentId,
    providerPayId: paymentRow.providerPayId,
    orderPublicId: paymentRow.orderPublicId,
  });

  if (!dispatch) {
    return;
  }

  try {
    const [orderLines, authUser] = await Promise.all([
      loadOrderLines(paymentRow.orderId),
      paymentRow.userId ? getNeonUserById(paymentRow.userId) : Promise.resolve(null),
    ]);

    const recipientEmail =
      normalizeNullable(paymentRow.guestEmail) ?? normalizeNullable(authUser?.email);
    if (!recipientEmail) {
      throw new Error("Nu exista email destinatar pentru confirmarea platii.");
    }

    const delivery = await sendPaymentConfirmationEmail({
      to: recipientEmail,
      orderPublicId: paymentRow.orderPublicId,
      amount: parseNumeric(paymentRow.total),
      currency: paymentRow.currency ?? "MDL",
      paidAt: paymentRow.paidAt ?? new Date().toISOString(),
      items: orderLines,
      delivery: {
        recipientName: paymentRow.recipientName,
        phone: paymentRow.phone,
        city: paymentRow.city,
        street: paymentRow.street,
        region: paymentRow.region,
        postalCode: paymentRow.postalCode,
        country: paymentRow.country,
      },
    });

    if (!delivery.delivered) {
      throw new Error("Serviciul de email transactional nu este configurat.");
    }

    await db
      .update(evenimentePlata)
      .set({
        processingNote: "payment_confirmation_email_sent",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, dispatch.eventId));

    logMaibOperationalEvent({
      event: "payment_confirmation_email_sent",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        merchantName: companyProfile.merchantName,
      },
    });
  } catch (error) {
    await db
      .update(evenimentePlata)
      .set({
        processingNote: "payment_confirmation_email_failed",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, dispatch.eventId));

    logMaibOperationalEvent({
      event: "payment_confirmation_email_failed",
      severity: "warn",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        message: error instanceof Error ? error.message : "unknown_error",
      },
    });
  }
};

const sendAdminOrderNotificationEmailIfNeeded = async (paymentId: number) => {
  const [paymentRow] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      providerPayId: plati.providerPayId,
      total: comenzi.total,
      currency: plati.currency,
      paidAt: plati.processedAt,
      guestEmail: comenzi.emailVizitator,
      userId: comenzi.userId,
      phone: comenzi.telefon,
      recipientName: adrese.numeDestinatar,
      city: adrese.oras,
      street: adrese.strada,
      region: adrese.regiune,
      postalCode: adrese.codPostal,
      country: adrese.tara,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .innerJoin(adrese, eq(adrese.id, comenzi.adresaId))
    .where(eq(plati.id, paymentId))
    .limit(1);

  if (!paymentRow?.orderPublicId) {
    return;
  }

  const adminRecipients = (
    process.env.ADMIN_ORDER_NOTIFICATION_EMAIL?.trim() || companyProfile.supportEmail
  )
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (adminRecipients.length === 0) {
    return;
  }

  const dispatch = await claimAdminOrderNotificationDispatch({
    paymentId: paymentRow.paymentId,
    providerPayId: paymentRow.providerPayId,
    orderPublicId: paymentRow.orderPublicId,
  });

  if (!dispatch) {
    return;
  }

  try {
    const [orderLines, authUser] = await Promise.all([
      loadOrderLines(paymentRow.orderId),
      paymentRow.userId ? getNeonUserById(paymentRow.userId) : Promise.resolve(null),
    ]);

    const customerEmail =
      normalizeNullable(paymentRow.guestEmail) ?? normalizeNullable(authUser?.email);

    const delivery = await sendAdminOrderNotificationEmail({
      to: adminRecipients,
      orderPublicId: paymentRow.orderPublicId,
      amount: parseNumeric(paymentRow.total),
      currency: paymentRow.currency ?? "MDL",
      paidAt: paymentRow.paidAt ?? new Date().toISOString(),
      customerEmail,
      customerName: authUser?.name ?? paymentRow.recipientName,
      customerPhone: paymentRow.phone,
      items: orderLines,
      delivery: {
        recipientName: paymentRow.recipientName,
        phone: paymentRow.phone,
        city: paymentRow.city,
        street: paymentRow.street,
        region: paymentRow.region,
        postalCode: paymentRow.postalCode,
        country: paymentRow.country,
      },
    });

    if (!delivery.delivered) {
      throw new Error("Serviciul de email transactional nu este configurat.");
    }

    await db
      .update(evenimentePlata)
      .set({
        processingNote: "admin_order_notification_email_sent",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, dispatch.eventId));

    logMaibOperationalEvent({
      event: "admin_order_notification_email_sent",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        recipients: adminRecipients.join(","),
      },
    });
  } catch (error) {
    await db
      .update(evenimentePlata)
      .set({
        processingNote: "admin_order_notification_email_failed",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, dispatch.eventId));

    logMaibOperationalEvent({
      event: "admin_order_notification_email_failed",
      severity: "warn",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        message: error instanceof Error ? error.message : "unknown_error",
      },
    });
  }
};

const sendCashOnDeliveryNotificationsIfNeeded = async (paymentId: number) => {
  const [paymentRow] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      total: comenzi.total,
      currency: plati.currency,
      createdAt: plati.createdAt,
      guestEmail: comenzi.emailVizitator,
      userId: comenzi.userId,
      phone: comenzi.telefon,
      recipientName: adrese.numeDestinatar,
      city: adrese.oras,
      street: adrese.strada,
      region: adrese.regiune,
      postalCode: adrese.codPostal,
      country: adrese.tara,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .innerJoin(adrese, eq(adrese.id, comenzi.adresaId))
    .where(eq(plati.id, paymentId))
    .limit(1);

  if (!paymentRow?.orderPublicId) {
    return;
  }

  const [orderLines, authUser] = await Promise.all([
    loadOrderLines(paymentRow.orderId),
    paymentRow.userId ? getNeonUserById(paymentRow.userId) : Promise.resolve(null),
  ]);

  const recipientEmail =
    normalizeNullable(paymentRow.guestEmail) ?? normalizeNullable(authUser?.email);
  const customerPayload = {
    orderPublicId: paymentRow.orderPublicId,
    amount: parseNumeric(paymentRow.total),
    currency: paymentRow.currency ?? "MDL",
    createdAt: paymentRow.createdAt ?? new Date().toISOString(),
    customerEmail: recipientEmail,
    customerName: authUser?.name ?? paymentRow.recipientName,
    customerPhone: paymentRow.phone,
    items: orderLines,
    delivery: {
      recipientName: paymentRow.recipientName,
      phone: paymentRow.phone,
      city: paymentRow.city,
      street: paymentRow.street,
      region: paymentRow.region,
      postalCode: paymentRow.postalCode,
      country: paymentRow.country,
    },
  };

  if (recipientEmail) {
    const customerDispatch = await claimCashOnDeliveryCustomerDispatch({
      paymentId: paymentRow.paymentId,
      orderPublicId: paymentRow.orderPublicId,
    });

    if (customerDispatch) {
      try {
        const delivery = await sendOrderPlacedCustomerEmail({
          ...customerPayload,
          to: recipientEmail,
        });

        if (!delivery.delivered) {
          throw new Error("Serviciul de email transactional nu este configurat.");
        }

        await db
          .update(evenimentePlata)
          .set({
            processingNote: "cash_on_delivery_customer_email_sent",
            processedAt: sql`now()`,
          })
          .where(eq(evenimentePlata.id, customerDispatch.eventId));
      } catch (error) {
        await db
          .update(evenimentePlata)
          .set({
            processingNote: "cash_on_delivery_customer_email_failed",
            processedAt: sql`now()`,
          })
          .where(eq(evenimentePlata.id, customerDispatch.eventId));

        logMaibOperationalEvent({
          event: "cash_on_delivery_customer_email_failed",
          severity: "warn",
          meta: {
            paymentId,
            orderPublicId: paymentRow.orderPublicId,
            message: error instanceof Error ? error.message : "unknown_error",
          },
        });
      }
    }
  }

  const adminRecipients = (
    process.env.ADMIN_ORDER_NOTIFICATION_EMAIL?.trim() || companyProfile.supportEmail
  )
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (adminRecipients.length === 0) {
    return;
  }

  const adminDispatch = await claimCashOnDeliveryAdminDispatch({
    paymentId: paymentRow.paymentId,
    orderPublicId: paymentRow.orderPublicId,
  });

  if (!adminDispatch) {
    return;
  }

  try {
    const delivery = await sendOrderPlacedAdminEmail({
      ...customerPayload,
      to: adminRecipients,
    });

    if (!delivery.delivered) {
      throw new Error("Serviciul de email transactional nu este configurat.");
    }

    await db
      .update(evenimentePlata)
      .set({
        processingNote: "cash_on_delivery_admin_email_sent",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, adminDispatch.eventId));
  } catch (error) {
    await db
      .update(evenimentePlata)
      .set({
        processingNote: "cash_on_delivery_admin_email_failed",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, adminDispatch.eventId));

    logMaibOperationalEvent({
      event: "cash_on_delivery_admin_email_failed",
      severity: "warn",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        message: error instanceof Error ? error.message : "unknown_error",
      },
    });
  }
};

const logOperationalOutcome = (args: {
  source: "callback" | "sync" | "reconcile";
  outcome: {
    paymentId: number | null;
    orderPublicId: string | null;
    status: InternalPaymentStatus;
    note: string;
  };
}) => {
  if (
    args.outcome.status !== "suspecta" &&
    args.outcome.note !== "payment_not_found" &&
    args.outcome.note !== "ignored_regression"
  ) {
    return;
  }

  logMaibOperationalEvent({
    event: `payment_${args.source}_${args.outcome.note}`,
    severity: args.outcome.status === "suspecta" ? "warn" : "info",
    meta: {
      paymentId: args.outcome.paymentId,
      orderPublicId: args.outcome.orderPublicId,
      status: args.outcome.status,
      note: args.outcome.note,
    },
  });
};

const buildMaibCheckoutItems = (items: CheckoutCartItem[]) => {
  if (items.length > MAIB_MAX_ITEMS) {
    throw new Error(
      `Coșul depășește limita MAIB de ${MAIB_MAX_ITEMS} poziții. Reduce numărul de produse și reîncearcă.`,
    );
  }

  return items.map((item) => ({
    id: String(item.variantId),
    name: toMaibItemName(item.productName, item.variantId),
    price: Number(item.unitPrice.toFixed(2)),
    quantity: item.quantity,
  }));
};

const buildCheckoutResultUrl = (args: {
  appBaseUrl: string;
  orderPublicId: string;
  paymentId: number;
  paymentCreatedAt: string | null;
  state?: string;
}) => {
  const token = createCheckoutResultAccessToken({
    paymentId: args.paymentId,
    orderPublicId: args.orderPublicId,
    paymentCreatedAt: args.paymentCreatedAt,
  });
  const params = new URLSearchParams({
    orderId: args.orderPublicId,
    token,
  });

  if (args.state) {
    params.set("state", args.state);
  }

  return `${args.appBaseUrl}/checkout/rezultat?${params.toString()}`;
};

const switchPaymentToCashOnDeliveryTx = async (args: {
  tx: DbTransaction;
  paymentId: number;
}) => {
  await args.tx
    .update(plati)
    .set({
      provider: "maib",
      providerPayId: null,
      providerOrderId: null,
      metoda: "cash_on_delivery",
      payUrl: null,
      expiresAt: null,
      gatewayStatus: "cash_on_delivery_pending",
      gatewayStatusCode: null,
      gatewayStatusMessage: "Clientul va achita comanda la livrare.",
      lastCallbackAt: null,
      lastSyncedAt: null,
      rrn: null,
      approval: null,
      cardNumberMasked: null,
      callbackSignature: null,
      signatureVerifiedAt: null,
      raspunsRaw: serializeMaibPayloadForStorage({
        stage: "cash_on_delivery_switched",
      }),
    })
    .where(eq(plati.id, args.paymentId));
};

type ExistingCheckoutAttemptResolution = {
  mode: "redirect";
  redirectUrl: string;
  payUrl?: string | null;
  paymentId: number;
  orderPublicId: string | null;
  reused: boolean;
  notifyCashOnDelivery?: boolean;
};

const resolveExistingCheckoutAttempt = async (args: {
  checkoutOwnerId: string;
  input: Pick<z.infer<typeof checkoutInputSchema>, "idempotencyKey" | "paymentMethod">;
}): Promise<ExistingCheckoutAttemptResolution | null> => {
  const existingByIdempotency = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      provider: plati.provider,
      method: plati.metoda,
      payUrl: plati.payUrl,
      status: plati.status,
      expiresAt: plati.expiresAt,
      paymentCreatedAt: plati.createdAt,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(eq(plati.idempotencyKey, args.input.idempotencyKey))
    .limit(1);

  const existingPayment = existingByIdempotency[0];
  if (existingPayment) {
    const appBaseUrl = await resolveAppBaseUrl();
    const existingSummary = await loadPaymentSummaryById(existingPayment.paymentId);
    const reconciledExistingPayment =
      existingSummary && isActivePaymentStatus(existingSummary.status)
        ? await cleanupExpiredActivePayment(existingSummary)
        : existingSummary;

    if (
      args.input.paymentMethod === "card" &&
      reconciledExistingPayment?.payUrl &&
      !isExpired(reconciledExistingPayment.expiresAt)
    ) {
      return {
        mode: "redirect" as const,
        redirectUrl: reconciledExistingPayment.payUrl,
        payUrl: reconciledExistingPayment.payUrl,
        paymentId: reconciledExistingPayment.paymentId,
        orderPublicId: reconciledExistingPayment.orderPublicId,
        reused: true,
      };
    }

    if (
      existingPayment.method === "cash_on_delivery" &&
      existingPayment.orderPublicId
    ) {
      return {
        mode: "redirect" as const,
        redirectUrl: buildCheckoutResultUrl({
          appBaseUrl,
          orderPublicId: existingPayment.orderPublicId,
          paymentId: existingPayment.paymentId,
          paymentCreatedAt: existingPayment.paymentCreatedAt,
          state: "pending",
        }),
        paymentId: existingPayment.paymentId,
        orderPublicId: existingPayment.orderPublicId,
        reused: true,
        notifyCashOnDelivery: true,
      };
    }

    throw new Error(
      "Cererea curentă de checkout a fost deja procesată. Reîncarcă pagina pentru o încercare nouă.",
    );
  }

  const activePayment = await cleanupExpiredActivePayment(
    await loadActivePaymentSummary(args.checkoutOwnerId),
  );
  if (
    args.input.paymentMethod === "card" &&
    activePayment?.payUrl &&
    !isExpired(activePayment.expiresAt)
  ) {
    return {
      mode: "redirect" as const,
      redirectUrl: activePayment.payUrl,
      payUrl: activePayment.payUrl,
      paymentId: activePayment.paymentId,
      orderPublicId: activePayment.orderPublicId,
      reused: true,
    };
  }

  if (args.input.paymentMethod === "card" && activePayment) {
    throw new Error(
      "Plata anterioară este încă în reconciliere cu MAIB. Verifică pagina de rezultat înainte să pornești o comandă nouă.",
    );
  }

  return null;
};

const resolveLockedExistingCheckoutAttemptTx = async (args: {
  tx: DbTransaction;
  checkoutOwnerId: string;
  input: Pick<z.infer<typeof checkoutInputSchema>, "idempotencyKey" | "paymentMethod">;
  appBaseUrl: string;
  clearCartOnCashOnDeliverySwitch?: boolean;
  guestCodVerification?: PreparedGuestCodVerification | null;
  trustedClientIp?: string | null;
}): Promise<ExistingCheckoutAttemptResolution | null> => {
  const [lockedExistingPayment] = await args.tx
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      provider: plati.provider,
      method: plati.metoda,
      payUrl: plati.payUrl,
      status: plati.status,
      expiresAt: plati.expiresAt,
      paymentCreatedAt: plati.createdAt,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(eq(plati.idempotencyKey, args.input.idempotencyKey))
    .limit(1);

  const lockedExistingPayUrl = sanitizeStoredMaibPayUrl(lockedExistingPayment?.payUrl);
  if (
    args.input.paymentMethod === "card" &&
    lockedExistingPayUrl &&
    !isExpired(lockedExistingPayment?.expiresAt)
  ) {
    return {
      mode: "redirect" as const,
      redirectUrl: lockedExistingPayUrl,
      payUrl: lockedExistingPayUrl,
      paymentId: lockedExistingPayment.paymentId,
      orderPublicId: lockedExistingPayment.orderPublicId,
      reused: true,
    };
  }

  if (
    lockedExistingPayment?.method === "cash_on_delivery" &&
    lockedExistingPayment.orderPublicId
  ) {
    return {
      mode: "redirect" as const,
      redirectUrl: buildCheckoutResultUrl({
        appBaseUrl: args.appBaseUrl,
        orderPublicId: lockedExistingPayment.orderPublicId,
        paymentId: lockedExistingPayment.paymentId,
        paymentCreatedAt: lockedExistingPayment.paymentCreatedAt,
        state: "pending",
      }),
      paymentId: lockedExistingPayment.paymentId,
      orderPublicId: lockedExistingPayment.orderPublicId,
      reused: true,
      notifyCashOnDelivery: true,
    };
  }

  if (
    args.input.paymentMethod === "cash_on_delivery" &&
    lockedExistingPayment?.orderPublicId
  ) {
    if (args.guestCodVerification) {
      await consumeGuestCodVerificationTx(args.tx, {
        verification: args.guestCodVerification,
        trustedClientIp: args.trustedClientIp ?? null,
      });
    }
    await switchPaymentToCashOnDeliveryTx({
      tx: args.tx,
      paymentId: lockedExistingPayment.paymentId,
    });
    if (args.clearCartOnCashOnDeliverySwitch) {
      await clearCartTx(args.tx, args.checkoutOwnerId);
    }
    return {
      mode: "redirect" as const,
      redirectUrl: buildCheckoutResultUrl({
        appBaseUrl: args.appBaseUrl,
        orderPublicId: lockedExistingPayment.orderPublicId,
        paymentId: lockedExistingPayment.paymentId,
        paymentCreatedAt: lockedExistingPayment.paymentCreatedAt,
        state: "pending",
      }),
      paymentId: lockedExistingPayment.paymentId,
      orderPublicId: lockedExistingPayment.orderPublicId,
      reused: true,
      notifyCashOnDelivery: true,
    };
  }

  if (lockedExistingPayment) {
    throw new Error(
      "Cererea curentă de checkout a fost deja procesată. Reîncarcă pagina pentru o încercare nouă.",
    );
  }

  const lockedActivePayment = await loadActivePaymentSummaryTx(
    args.tx,
    args.checkoutOwnerId,
  );
  if (
    args.input.paymentMethod === "card" &&
    lockedActivePayment?.payUrl &&
    !isExpired(lockedActivePayment.expiresAt)
  ) {
    return {
      mode: "redirect" as const,
      redirectUrl: lockedActivePayment.payUrl,
      payUrl: lockedActivePayment.payUrl,
      paymentId: lockedActivePayment.paymentId,
      orderPublicId: lockedActivePayment.orderPublicId,
      reused: true,
    };
  }

  if (
    args.input.paymentMethod === "cash_on_delivery" &&
    lockedActivePayment?.orderPublicId
  ) {
    if (args.guestCodVerification) {
      await consumeGuestCodVerificationTx(args.tx, {
        verification: args.guestCodVerification,
        trustedClientIp: args.trustedClientIp ?? null,
      });
    }
    await switchPaymentToCashOnDeliveryTx({
      tx: args.tx,
      paymentId: lockedActivePayment.paymentId,
    });
    if (args.clearCartOnCashOnDeliverySwitch) {
      await clearCartTx(args.tx, args.checkoutOwnerId);
    }
    return {
      mode: "redirect" as const,
      redirectUrl: buildCheckoutResultUrl({
        appBaseUrl: args.appBaseUrl,
        orderPublicId: lockedActivePayment.orderPublicId,
        paymentId: lockedActivePayment.paymentId,
        paymentCreatedAt: lockedActivePayment.createdAt,
        state: "pending",
      }),
      paymentId: lockedActivePayment.paymentId,
      orderPublicId: lockedActivePayment.orderPublicId,
      reused: true,
      notifyCashOnDelivery: true,
    };
  }

  if (lockedActivePayment) {
    throw new Error(
      "Plata anterioară este încă în reconciliere cu MAIB. Verifică pagina de rezultat înainte să pornești o comandă nouă.",
    );
  }

  return null;
};

const createCheckoutAttempt = async (args: {
  checkoutOwnerId: string;
  authUserId: string | null;
  input: z.infer<typeof checkoutInputSchema>;
  clientIp: string;
  guestCodVerification?: PreparedGuestCodVerification | null;
}) => {
  const reusableAttempt = await resolveExistingCheckoutAttempt({
    checkoutOwnerId: args.checkoutOwnerId,
    input: args.input,
  });
  if (reusableAttempt) {
    if (reusableAttempt.notifyCashOnDelivery) {
      await sendCashOnDeliveryNotificationsIfNeeded(reusableAttempt.paymentId);
    }

    return reusableAttempt;
  }

  const cartSnapshot = await getCartSnapshot(args.checkoutOwnerId);
  if (cartSnapshot.items.length === 0) {
    throw new Error("Coșul este gol. Adaugă produse înainte de checkout.");
  }
  if (cartSnapshot.items.length > MAIB_MAX_ITEMS) {
    throw new Error(
      `Coșul depășește limita MAIB de ${MAIB_MAX_ITEMS} poziții. Reduce numărul de produse și reîncearcă.`,
    );
  }

  const authUser = args.authUserId ? await getNeonUserById(args.authUserId) : null;
  const customerEmail = resolveCheckoutCustomerEmail(
    args.input.email,
    authUser?.email ?? null,
  );

  const appBaseUrl = await resolveAppBaseUrl();
  const callbackUrl = `${appBaseUrl}/api/payments/maib/callback`;
  const expiresAt =
    args.input.paymentMethod === "card"
      ? new Date(Date.now() + 10 * 60 * 1000).toISOString()
      : null;

  const created = await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${args.checkoutOwnerId}))`,
    );

    const lockedReusableAttempt = await resolveLockedExistingCheckoutAttemptTx({
      tx,
      checkoutOwnerId: args.checkoutOwnerId,
      input: args.input,
      appBaseUrl,
      clearCartOnCashOnDeliverySwitch: true,
      guestCodVerification: args.guestCodVerification,
      trustedClientIp: args.clientIp,
    });
    if (lockedReusableAttempt) {
      return lockedReusableAttempt;
    }

    const checkoutItems = await loadCartItemsForCheckoutTx(tx, args.checkoutOwnerId);
    if (checkoutItems.length === 0) {
      throw new Error("Coșul nu mai conține produse valide.");
    }
    if (checkoutItems.length > MAIB_MAX_ITEMS) {
      throw new Error(
        `Coșul depășește limita MAIB de ${MAIB_MAX_ITEMS} poziții. Reduce numărul de produse și reîncearcă.`,
      );
    }

    const total = Number(
      checkoutItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2),
    );
    if (args.input.paymentMethod === "cash_on_delivery" && args.guestCodVerification) {
      await consumeGuestCodVerificationTx(tx, {
        verification: args.guestCodVerification,
        trustedClientIp: args.clientIp,
      });
    }
    const orderPublicId = randomUUID();
    const snapshotAddressId = await createSnapshotAddressTx(tx, {
      authUserId: args.authUserId,
      input: args.input,
    });

    const [order] = await tx
      .insert(comenzi)
      .values({
        publicId: orderPublicId,
        userId: args.authUserId,
        checkoutOwnerId: args.checkoutOwnerId,
        emailVizitator: args.authUserId ? null : customerEmail,
        telefon: args.input.phone,
        esteGuest: !args.authUserId,
        adresaId: snapshotAddressId,
        subtotal: total.toFixed(2),
        taxa: "0.00",
        discount: "0.00",
        total: total.toFixed(2),
        status: "in_asteptare",
      })
      .returning({
        id: comenzi.id,
        publicId: comenzi.publicId,
      });

    await tx.insert(itemeComanda).values(
      checkoutItems.map((item) => ({
        comandaId: order.id,
        variantaProdusId: item.variantId,
        cantitate: item.quantity,
        pretUnitar: item.unitPrice.toFixed(2),
        numeProdusSnapshot: item.productName,
        skuProdusSnapshot: item.sku ?? `VAR-${item.variantId}`,
      })),
    );

    await reserveStockForOrderTx(tx, order.id, order.publicId ?? orderPublicId, checkoutItems);

    const paymentValues =
      args.input.paymentMethod === "card"
        ? {
            comandaId: order.id,
            provider: "maib" as const,
            idempotencyKey: args.input.idempotencyKey,
            metoda: "maib_ecomm_card",
            status: "initiata" as const,
            valoare: total.toFixed(2),
            amountMinor: toAmountMinor(total),
            currency: "MDL",
            clientIp: args.clientIp,
            expiresAt,
            raspunsRaw: serializeMaibPayloadForStorage({
              stage: "order_created",
              orderPublicId,
            }),
          }
        : {
            comandaId: order.id,
            provider: "maib" as const,
            idempotencyKey: args.input.idempotencyKey,
            metoda: "cash_on_delivery",
            status: "initiata" as const,
            valoare: total.toFixed(2),
            amountMinor: toAmountMinor(total),
            currency: "MDL",
            clientIp: args.clientIp,
            gatewayStatus: "cash_on_delivery_pending",
            gatewayStatusMessage: "Clientul va achita comanda la livrare.",
            raspunsRaw: serializeMaibPayloadForStorage({
              stage: "cash_on_delivery_order_created",
              orderPublicId,
            }),
          };

    const [payment] = await tx
      .insert(plati)
      .values(paymentValues)
      .returning({
        id: plati.id,
        createdAt: plati.createdAt,
      });

    const resultUrl = buildCheckoutResultUrl({
      appBaseUrl,
      orderPublicId: order.publicId ?? orderPublicId,
      paymentId: payment.id,
      paymentCreatedAt: payment.createdAt,
      state: args.input.paymentMethod === "card" ? "success" : "pending",
    });
    const failUrl = buildCheckoutResultUrl({
      appBaseUrl,
      orderPublicId: order.publicId ?? orderPublicId,
      paymentId: payment.id,
      paymentCreatedAt: payment.createdAt,
      state: "failed",
    });

    if (args.input.paymentMethod === "cash_on_delivery") {
      await clearCartTx(tx, args.checkoutOwnerId);
      return {
        mode: "redirect" as const,
        redirectUrl: resultUrl,
        paymentId: payment.id,
        orderPublicId: order.publicId ?? orderPublicId,
        notifyCashOnDelivery: true,
      };
    }

    return {
      mode: "created" as const,
      orderId: order.id,
      orderPublicId: order.publicId ?? orderPublicId,
      paymentId: payment.id,
      clientIp: args.clientIp,
      amount: total,
      customerEmail,
      checkoutItems,
      callbackUrl,
      okUrl: resultUrl,
      failUrl,
      clientName: args.input.clientName,
      phone: args.input.phone,
      checkoutOwnerId: args.checkoutOwnerId,
      clearCartOnSuccess: true,
      restoreCartOnFailure: true,
    };
  });

  if (created.mode === "redirect") {
    if (created.notifyCashOnDelivery) {
      await sendCashOnDeliveryNotificationsIfNeeded(created.paymentId);
    }

    return {
      mode: "redirect" as const,
      redirectUrl: created.redirectUrl,
      payUrl: "payUrl" in created ? created.payUrl : undefined,
      paymentId: created.paymentId,
      orderPublicId: created.orderPublicId,
      reused: "reused" in created ? created.reused : false,
    };
  }

  return initiateCheckoutPayment(created);
};

export const getCheckoutPageData = async (
  checkoutOwnerId: string,
  authUserId: string | null,
) => {
  const [cart, addresses, activePayment, authUser] = await Promise.all([
    getCartSnapshot(checkoutOwnerId),
    loadCheckoutAddresses(authUserId),
    cleanupExpiredActivePayment(await loadActivePaymentSummary(checkoutOwnerId)),
    authUserId ? getNeonUserById(authUserId) : Promise.resolve(null),
  ]);

  return {
    cart,
    addresses,
    activePayment,
    checkoutOwnerId,
    customer: authUser
      ? {
          name: authUser.name,
          email: authUser.email,
        }
      : null,
    defaultIdempotencyKey: buildPaymentIdempotencyKey(),
    isAuthenticated: Boolean(authUserId),
    isGuest: isGuestUserId(checkoutOwnerId),
    guestCashOnDeliveryEnabled: isGuestCashOnDeliveryEnabled(),
  };
};

export const getQuickCheckoutDialogData = async (
  checkoutOwnerId: string,
  authUserId: string | null,
) => {
  const data = await getCheckoutPageData(checkoutOwnerId, authUserId);
  return {
    addresses: data.addresses,
    customer: data.customer,
    checkoutOwnerId: data.checkoutOwnerId,
    isAuthenticated: data.isAuthenticated,
    isGuest: data.isGuest,
    guestCashOnDeliveryEnabled: data.guestCashOnDeliveryEnabled,
    defaultIdempotencyKey: buildPaymentIdempotencyKey(),
  };
};

export const startCheckoutPayment = async (args: {
  checkoutOwnerId: string;
  authUserId: string | null;
  payload: unknown;
}) => {
  const input = checkoutInputSchema.parse(args.payload);
  const requestHeaders = await headers();
  const trustedClientIp = getTrustedClientIp(requestHeaders);
  const clientIp =
    extractBestEffortIpv4([trustedClientIp]) ??
    (process.env.NODE_ENV === "production" ? null : "127.0.0.1");

  if (!clientIp) {
    throw new Error("Nu am putut determina un IPv4 valid pentru checkout-ul MAIB.");
  }

  const authUser = args.authUserId ? await getNeonUserById(args.authUserId) : null;
  const customerEmail = resolveCheckoutCustomerEmail(
    input.email,
    authUser?.email ?? null,
  );
  const guestCodVerification = isGuestCashOnDeliveryRequest({
    checkoutOwnerId: args.checkoutOwnerId,
    authUserId: args.authUserId,
    paymentMethod: input.paymentMethod,
  })
    ? await prepareGuestCodVerificationForCheckout({
        token: input.guestCodVerificationToken,
        checkoutOwnerId: args.checkoutOwnerId,
        email: customerEmail,
      })
    : null;

  return createCheckoutAttempt({
    checkoutOwnerId: args.checkoutOwnerId,
    authUserId: args.authUserId,
    input,
    clientIp,
    guestCodVerification,
  });
};

export const startQuickCheckoutPayment = async (args: {
  checkoutOwnerId: string;
  authUserId: string | null;
  payload: unknown;
}) => {
  const input = quickCheckoutInputSchema.parse(args.payload);
  const requestHeaders = await headers();
  const trustedClientIp = getTrustedClientIp(requestHeaders);
  const clientIp =
    extractBestEffortIpv4([trustedClientIp]) ??
    (process.env.NODE_ENV === "production" ? null : "127.0.0.1");

  if (!clientIp) {
    throw new Error("Nu am putut determina un IPv4 valid pentru checkout.");
  }

  const reusableAttempt = await resolveExistingCheckoutAttempt({
    checkoutOwnerId: args.checkoutOwnerId,
    input,
  });
  if (reusableAttempt) {
    if (reusableAttempt.notifyCashOnDelivery) {
      await sendCashOnDeliveryNotificationsIfNeeded(reusableAttempt.paymentId);
    }

    return reusableAttempt;
  }

  const authUser = args.authUserId ? await getNeonUserById(args.authUserId) : null;
  const customerEmail = resolveCheckoutCustomerEmail(
    input.email,
    authUser?.email ?? null,
  );
  const guestCodVerification = isGuestCashOnDeliveryRequest({
    checkoutOwnerId: args.checkoutOwnerId,
    authUserId: args.authUserId,
    paymentMethod: input.paymentMethod,
  })
    ? await prepareGuestCodVerificationForCheckout({
        token: input.guestCodVerificationToken,
        checkoutOwnerId: args.checkoutOwnerId,
        email: customerEmail,
      })
    : null;

  const appBaseUrl = await resolveAppBaseUrl();
  const callbackUrl = `${appBaseUrl}/api/payments/maib/callback`;
  const expiresAt =
    input.paymentMethod === "card"
      ? new Date(Date.now() + 10 * 60 * 1000).toISOString()
      : null;

  const created = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${args.checkoutOwnerId}))`);

    const lockedReusableAttempt = await resolveLockedExistingCheckoutAttemptTx({
      tx,
      checkoutOwnerId: args.checkoutOwnerId,
      input,
      appBaseUrl,
      clearCartOnCashOnDeliverySwitch: false,
      guestCodVerification,
      trustedClientIp: clientIp,
    });
    if (lockedReusableAttempt) {
      return lockedReusableAttempt;
    }

    const item = await loadQuickCheckoutItemTx(tx, input.variantId, input.quantity);
    if (!item) {
      throw new Error("Produsul nu mai este disponibil pentru comandă instant.");
    }

    const total = Number(item.lineTotal.toFixed(2));
    if (input.paymentMethod === "cash_on_delivery" && guestCodVerification) {
      await consumeGuestCodVerificationTx(tx, {
        verification: guestCodVerification,
        trustedClientIp: clientIp,
      });
    }
    const orderPublicId = randomUUID();
    const snapshotAddressId = await createSnapshotAddressTx(tx, {
      authUserId: args.authUserId,
      input,
    });

    const [order] = await tx
      .insert(comenzi)
      .values({
        publicId: orderPublicId,
        userId: args.authUserId,
        checkoutOwnerId: args.checkoutOwnerId,
        emailVizitator: args.authUserId ? null : customerEmail,
        telefon: input.phone,
        esteGuest: !args.authUserId,
        adresaId: snapshotAddressId,
        subtotal: total.toFixed(2),
        taxa: "0.00",
        discount: "0.00",
        total: total.toFixed(2),
        status: "in_asteptare",
      })
      .returning({
        id: comenzi.id,
        publicId: comenzi.publicId,
      });

    await tx.insert(itemeComanda).values({
      comandaId: order.id,
      variantaProdusId: item.variantId,
      cantitate: item.quantity,
      pretUnitar: item.unitPrice.toFixed(2),
      numeProdusSnapshot: item.productName,
      skuProdusSnapshot: item.sku ?? `VAR-${item.variantId}`,
    });

    await reserveStockForOrderTx(tx, order.id, order.publicId ?? orderPublicId, [item]);

    const paymentValues =
      input.paymentMethod === "card"
        ? {
            comandaId: order.id,
            provider: "maib" as const,
            idempotencyKey: input.idempotencyKey,
            metoda: "maib_ecomm_card",
            status: "initiata" as const,
            valoare: total.toFixed(2),
            amountMinor: toAmountMinor(total),
            currency: "MDL",
            clientIp,
            expiresAt,
            raspunsRaw: serializeMaibPayloadForStorage({
              stage: "quick_order_created",
              orderPublicId,
              variantId: input.variantId,
            }),
          }
        : {
            comandaId: order.id,
            provider: "maib" as const,
            idempotencyKey: input.idempotencyKey,
            metoda: "cash_on_delivery",
            status: "initiata" as const,
            valoare: total.toFixed(2),
            amountMinor: toAmountMinor(total),
            currency: "MDL",
            clientIp,
            gatewayStatus: "cash_on_delivery_pending",
            gatewayStatusMessage: "Clientul va achita comanda la livrare.",
            raspunsRaw: serializeMaibPayloadForStorage({
              stage: "quick_cash_on_delivery_order_created",
              orderPublicId,
              variantId: input.variantId,
            }),
          };

    const [payment] = await tx
      .insert(plati)
      .values(paymentValues)
      .returning({
        id: plati.id,
        createdAt: plati.createdAt,
      });

    const resultUrl = buildCheckoutResultUrl({
      appBaseUrl,
      orderPublicId: order.publicId ?? orderPublicId,
      paymentId: payment.id,
      paymentCreatedAt: payment.createdAt,
      state: input.paymentMethod === "card" ? "success" : "pending",
    });
    const failUrl = buildCheckoutResultUrl({
      appBaseUrl,
      orderPublicId: order.publicId ?? orderPublicId,
      paymentId: payment.id,
      paymentCreatedAt: payment.createdAt,
      state: "failed",
    });

    if (input.paymentMethod === "cash_on_delivery") {
      return {
        mode: "redirect" as const,
        redirectUrl: resultUrl,
        paymentId: payment.id,
        orderPublicId: order.publicId ?? orderPublicId,
        notifyCashOnDelivery: true,
      };
    }

    return {
      mode: "created" as const,
      orderId: order.id,
      orderPublicId: order.publicId ?? orderPublicId,
      paymentId: payment.id,
      clientIp,
      amount: total,
      customerEmail,
      checkoutItems: [item],
      callbackUrl,
      okUrl: resultUrl,
      failUrl,
      clientName: input.clientName,
      phone: input.phone,
      checkoutOwnerId: args.checkoutOwnerId,
      clearCartOnSuccess: false,
      restoreCartOnFailure: false,
    };
  });

  if (created.mode === "redirect") {
    if (created.notifyCashOnDelivery) {
      await sendCashOnDeliveryNotificationsIfNeeded(created.paymentId);
    }

    return {
      mode: "redirect" as const,
      redirectUrl: created.redirectUrl,
      payUrl: "payUrl" in created ? created.payUrl : undefined,
      paymentId: created.paymentId,
      orderPublicId: created.orderPublicId,
      reused: "reused" in created ? created.reused : false,
    };
  }

  return initiateCheckoutPayment(created);
};

export const handleMaibCallback = async (args: {
  rawPayload: string;
  sourceIp?: string | null;
  contentType?: string | null;
}) => {
  if (!args.contentType?.toLowerCase().includes("application/json")) {
    await recordRejectedMaibEvent({
      rawPayload: args.rawPayload,
      sourceIp: args.sourceIp,
      signatureValid: false,
      processingNote: "invalid_content_type",
    });
    logMaibOperationalEvent({
      event: "callback_invalid_content_type",
      severity: "warn",
      meta: {
        sourceIp: args.sourceIp ?? null,
      },
    });
    return { ok: false, status: 415, message: "Content-Type invalid." };
  }

  let payload: ReturnType<typeof parseMaibCallbackPayload>;
  try {
    payload = parseMaibCallbackPayload(JSON.parse(args.rawPayload));
  } catch {
    await recordRejectedMaibEvent({
      rawPayload: args.rawPayload,
      sourceIp: args.sourceIp,
      signatureValid: false,
      processingNote: "invalid_json",
    });
    logMaibOperationalEvent({
      event: "callback_invalid_json",
      severity: "warn",
      meta: {
        sourceIp: args.sourceIp ?? null,
      },
    });
    return { ok: false, status: 400, message: "Payload JSON invalid." };
  }

  const signatureValid = verifyMaibSignature(payload, getMaibSignatureKey());
  const callbackIpPolicy = getMaibCallbackIpPolicy();
  const allowedIps = getAllowedMaibCallbackIps();

  if (
    !isAllowedMaibCallbackIp({
      sourceIp: args.sourceIp,
      policy: callbackIpPolicy,
      allowedIps,
    })
  ) {
    await recordRejectedMaibEvent({
      rawPayload: args.rawPayload,
      sourceIp: args.sourceIp,
      signatureValid,
      processingNote: "unauthorized_ip",
    });
    logMaibOperationalEvent({
      event: "callback_unauthorized_ip",
      severity: "warn",
      meta: {
        sourceIp: args.sourceIp ?? null,
        providerPayId: payload.result.payId,
        policy: callbackIpPolicy,
      },
    });
    return { ok: false, status: 403, message: "IP sursă MAIB neautorizat." };
  }

  if (!signatureValid) {
    await recordRejectedMaibEvent({
      rawPayload: args.rawPayload,
      sourceIp: args.sourceIp,
      signatureValid: false,
      processingNote: "invalid_signature",
    });
    logMaibOperationalEvent({
      event: "callback_invalid_signature",
      severity: "warn",
      meta: {
        sourceIp: args.sourceIp ?? null,
        providerPayId: payload.result.payId,
      },
    });
    return { ok: false, status: 401, message: "Semnătura callback-ului este invalidă." };
  }

  const eventKey = buildMaibEventKey(args.rawPayload);
  const outcome = await processGatewayUpdate({
    providerPayId: payload.result.payId,
    providerOrderId: payload.result.orderId ?? null,
    amount: payload.result.amount,
    currency: payload.result.currency,
    gatewayStatus: payload.result.status,
    gatewayStatusCode: payload.result.statusCode ?? null,
    gatewayStatusMessage: payload.result.statusMessage ?? null,
    threeDs: payload.result.threeDs ?? null,
    rrn: payload.result.rrn ?? null,
    approval: payload.result.approval ?? null,
    cardNumberMasked: payload.result.cardNumber ?? null,
    rawPayload: args.rawPayload,
    callbackSignature: payload.signature,
    sourceIp: args.sourceIp ?? null,
    source: "callback",
    signatureValid,
    eventKey,
  });
  logOperationalOutcome({
    source: "callback",
    outcome,
  });

  if (outcome.paymentId && outcome.status === "reusita") {
    await sendPaymentConfirmationEmailIfNeeded(outcome.paymentId);
    await sendAdminOrderNotificationEmailIfNeeded(outcome.paymentId);
  }

  const callbackAcknowledgement = getMaibCallbackAcknowledgement(outcome);

  return {
    ok: callbackAcknowledgement.ok,
    status: callbackAcknowledgement.status,
    outcome,
    message: callbackAcknowledgement.message ?? undefined,
  };
};

export const syncMaibPaymentByProviderPayId = async (providerPayId: string) => {
  const paymentInfo = await getMaibPaymentInfo(providerPayId);
  const rawPayload = JSON.stringify(paymentInfo);
  const outcome = await processGatewayUpdate({
    providerPayId: paymentInfo.payId,
    providerOrderId: paymentInfo.orderId ?? null,
    amount: paymentInfo.amount,
    currency: paymentInfo.currency,
    gatewayStatus: paymentInfo.status,
    gatewayStatusCode: paymentInfo.statusCode ?? null,
    gatewayStatusMessage: paymentInfo.statusMessage ?? null,
    threeDs: paymentInfo.threeDs ?? null,
    rrn: paymentInfo.rrn ?? null,
    approval: paymentInfo.approval ?? null,
    cardNumberMasked: paymentInfo.cardNumber ?? null,
    rawPayload,
    sourceIp: null,
    source: "sync",
    signatureValid: true,
    eventKey: buildMaibEventKey(`sync:${providerPayId}:${rawPayload}`),
  });
  logOperationalOutcome({
    source: "sync",
    outcome,
  });

  if (outcome.paymentId && outcome.status === "reusita") {
    await sendPaymentConfirmationEmailIfNeeded(outcome.paymentId);
    await sendAdminOrderNotificationEmailIfNeeded(outcome.paymentId);
  }

  return outcome;
};

export const runPendingPaymentsReconciliation = async (limit = 20) => {
  const rows = await db
    .select({
      paymentId: plati.id,
      providerPayId: plati.providerPayId,
      status: plati.status,
      expiresAt: plati.expiresAt,
    })
    .from(plati)
    .where(inArray(plati.status, activePaymentStatuses))
    .orderBy(desc(plati.createdAt))
    .limit(limit);

  const results: Array<{
    paymentId: number;
    providerPayId: string | null;
    status: string;
    outcome: string;
  }> = [];

  for (const row of rows) {
    try {
      if (!row.providerPayId) {
        const payment = await loadOrderPaymentDetails(row.paymentId);
        const orderPublicId = payment?.orderPublicId;
        if (payment && orderPublicId && isExpired(row.expiresAt)) {
          await db.transaction(async (tx) => {
            await markPaymentAsCancelledTx(tx, {
              paymentId: row.paymentId,
              orderId: payment.orderId,
              orderPublicId,
              checkoutOwnerId: payment.checkoutOwnerId,
              nextStatus: "expirata",
              gatewayStatus: "TIMEOUT",
              gatewayStatusCode: null,
              gatewayStatusMessage: "Expirat prin reconciliere locală.",
              source: "local",
            });
          });
          results.push({
            paymentId: row.paymentId,
            providerPayId: null,
            status: row.status,
            outcome: "expired_locally",
          });
          logMaibOperationalEvent({
            event: "reconcile_expired_locally",
            severity: "warn",
            meta: {
              paymentId: row.paymentId,
            },
          });
          continue;
        }

        results.push({
          paymentId: row.paymentId,
          providerPayId: null,
          status: row.status,
          outcome: "missing_provider_pay_id",
        });
        continue;
      }

      const outcome = await syncMaibPaymentByProviderPayId(row.providerPayId);
      results.push({
        paymentId: row.paymentId,
        providerPayId: row.providerPayId,
        status: row.status,
        outcome: outcome.status,
      });
    } catch (error) {
      results.push({
        paymentId: row.paymentId,
        providerPayId: row.providerPayId,
        status: row.status,
        outcome: error instanceof Error ? error.message : "unknown_error",
      });
      logMaibOperationalEvent({
        event: "reconcile_failed",
        severity: "error",
        meta: {
          paymentId: row.paymentId,
          providerPayId: row.providerPayId,
          status: row.status,
          message: error instanceof Error ? error.message : "unknown_error",
        },
      });
    }
  }

  await purgeStoredPaymentArtifacts();
  return results;
};

export const runStaleCheckoutPaymentRemediation = async (args?: {
  staleMinutes?: number;
  duplicateWindowHours?: number;
  limit?: number;
}) => {
  const staleMinutes = Math.max(5, args?.staleMinutes ?? 30);
  const duplicateWindowHours = Math.max(1, args?.duplicateWindowHours ?? 24);
  const limit = Math.max(1, Math.min(args?.limit ?? 200, 500));
  const staleBefore = new Date(Date.now() - staleMinutes * 60 * 1000).toISOString();
  const duplicateSince = new Date(
    Date.now() - duplicateWindowHours * 60 * 60 * 1000,
  ).toISOString();

  const staleRows = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      checkoutOwnerId: comenzi.checkoutOwnerId,
      paymentStatus: plati.status,
      createdAt: plati.createdAt,
      paymentMethod: plati.metoda,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(
      and(
        inArray(plati.status, ["initiata", "suspecta"]),
        isNull(plati.providerPayId),
        lt(plati.createdAt, staleBefore),
      ),
    )
    .orderBy(desc(plati.createdAt))
    .limit(limit);

  const remediated: Array<{
    paymentId: number;
    orderId: number;
    orderPublicId: string | null;
    previousStatus: string;
    outcome: "cancelled";
  }> = [];

  for (const row of staleRows) {
    await db.transaction(async (tx) => {
      await markPaymentAsCancelledTx(tx, {
        paymentId: row.paymentId,
        orderId: row.orderId,
        orderPublicId: row.orderPublicId ?? `order-${row.orderId}`,
        checkoutOwnerId: row.checkoutOwnerId,
        restoreCart: row.paymentMethod !== "cash_on_delivery",
        nextStatus: "expirata",
        gatewayStatus: "LOCAL_REMEDIATION_TIMEOUT",
        gatewayStatusCode: null,
        gatewayStatusMessage:
          "Plata a fost anulata prin remedierea locală a sesiunilor fără providerPayId.",
        source: "local",
      });

      await tx
        .update(plati)
        .set({
          status: "expirata",
          gatewayStatus: "LOCAL_REMEDIATION_TIMEOUT",
          gatewayStatusMessage:
            "Plata a fost anulata prin remedierea locală a sesiunilor fără providerPayId.",
          processedAt: sql`now()`,
          raspunsRaw: serializeMaibPayloadForStorage({
            stage: "stale_payment_remediated",
            staleMinutes,
          }),
        })
        .where(eq(plati.id, row.paymentId));
    });

    remediated.push({
      paymentId: row.paymentId,
      orderId: row.orderId,
      orderPublicId: row.orderPublicId,
      previousStatus: row.paymentStatus,
      outcome: "cancelled",
    });
  }

  const duplicateCashOnDeliveryRows = await db
    .select({
      checkoutOwnerId: comenzi.checkoutOwnerId,
      orderPublicId: comenzi.publicId,
      paymentId: plati.id,
      createdAt: plati.createdAt,
      total: plati.valoare,
    })
    .from(plati)
    .innerJoin(comenzi, eq(comenzi.id, plati.comandaId))
    .where(
      and(
        eq(plati.metoda, "cash_on_delivery"),
        eq(comenzi.esteGuest, true),
        gt(plati.createdAt, duplicateSince),
      ),
    )
    .orderBy(desc(plati.createdAt))
    .limit(limit);

  const groupedDuplicates = new Map<
    string,
    Array<{
      orderPublicId: string | null;
      paymentId: number;
      createdAt: string | null;
      total: string | null;
    }>
  >();

  for (const row of duplicateCashOnDeliveryRows) {
    const checkoutOwnerId = row.checkoutOwnerId ?? "missing_checkout_owner";
    const bucket = groupedDuplicates.get(checkoutOwnerId) ?? [];
    bucket.push({
      orderPublicId: row.orderPublicId,
      paymentId: row.paymentId,
      createdAt: row.createdAt,
      total: row.total,
    });
    groupedDuplicates.set(checkoutOwnerId, bucket);
  }

  const duplicateCashOnDeliveryOwners = [...groupedDuplicates.entries()]
    .filter(([, rows]) => rows.length > 1)
    .map(([checkoutOwnerId, rows]) => ({
      checkoutOwnerId,
      rows,
    }));

  return {
    staleMinutes,
    duplicateWindowHours,
    remediated,
    duplicateCashOnDeliveryOwners,
  };
};

export const getCheckoutResultData = async (args: {
  payId?: string | null;
  orderId?: string | null;
  accessToken?: string | null;
  viewerId?: string | null;
  syncIfPending?: boolean;
}): Promise<{
  orderId: number;
  orderPublicId: string | null;
  orderStatus: string | null;
  total: string | null;
  createdAt: string | null;
  paidAt: string | null;
  paymentId: number | null;
  paymentStatus: InternalPaymentStatus | null;
  provider: string | null;
  paymentMethod: string | null;
  providerPayId: string | null;
  payUrl: string | null;
  gatewayStatus: string | null;
  gatewayStatusCode: string | null;
  gatewayStatusMessage: string | null;
  cardNumberMasked: string | null;
  rrn: string | null;
  approval: string | null;
  currency: string | null;
  expiresAt: string | null;
  items: CheckoutOrderLine[];
} | null> => {
  const orderId = normalizeNullable(args.orderId);
  const payId = normalizeNullable(args.payId);
  const accessToken = normalizeNullable(args.accessToken);
  const viewerId = normalizeNullable(args.viewerId);
  const syncIfPending = args.syncIfPending ?? true;

  const [row] = await db
    .select({
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      checkoutOwnerId: comenzi.checkoutOwnerId,
      orderStatus: comenzi.status,
      total: comenzi.total,
      createdAt: comenzi.createdAt,
      paidAt: plati.processedAt,
      paymentId: plati.id,
      paymentCreatedAt: plati.createdAt,
      paymentStatus: plati.status,
      provider: plati.provider,
      paymentMethod: plati.metoda,
      providerPayId: plati.providerPayId,
      payUrl: plati.payUrl,
      gatewayStatus: plati.gatewayStatus,
      gatewayStatusCode: plati.gatewayStatusCode,
      gatewayStatusMessage: plati.gatewayStatusMessage,
      cardNumberMasked: plati.cardNumberMasked,
      rrn: plati.rrn,
      approval: plati.approval,
      currency: plati.currency,
      expiresAt: plati.expiresAt,
    })
    .from(comenzi)
    .leftJoin(plati, eq(plati.comandaId, comenzi.id))
    .where(
      or(
        orderId ? eq(comenzi.publicId, orderId) : sql`false`,
        payId ? eq(plati.providerPayId, payId) : sql`false`,
      ),
    )
    .orderBy(desc(plati.createdAt))
    .limit(1);

  if (!row) {
    return null;
  }

  const isOwnedByViewer = Boolean(viewerId && row.checkoutOwnerId === viewerId);
  const hasValidAccessToken =
    typeof row.paymentId === "number" &&
    Boolean(row.orderPublicId) &&
    verifyCheckoutResultAccessToken(accessToken, {
      paymentId: row.paymentId,
      orderPublicId: row.orderPublicId ?? "",
      paymentCreatedAt: row.paymentCreatedAt,
    });

  if (!isOwnedByViewer && !hasValidAccessToken) {
    return null;
  }

  const paymentStatus = row.paymentStatus as InternalPaymentStatus | null;
  if (
    row.providerPayId &&
    paymentStatus &&
    activePaymentStatuses.includes(paymentStatus) &&
    syncIfPending
  ) {
    await syncMaibPaymentByProviderPayId(row.providerPayId);
    return getCheckoutResultData({
      ...args,
      syncIfPending: false,
    });
  }

  const items = await loadOrderLines(row.orderId);

  return {
    orderId: row.orderId,
    orderPublicId: row.orderPublicId,
    orderStatus: row.orderStatus,
    total: row.total ? String(row.total) : null,
    createdAt: row.createdAt,
    paidAt: row.paidAt,
    paymentId: row.paymentId,
    paymentStatus,
    provider: row.provider,
    paymentMethod: row.paymentMethod,
    providerPayId: row.providerPayId,
    payUrl: sanitizeStoredMaibPayUrl(row.payUrl),
    gatewayStatus: row.gatewayStatus,
    gatewayStatusCode: row.gatewayStatusCode,
    gatewayStatusMessage: row.gatewayStatusMessage,
    cardNumberMasked: row.cardNumberMasked,
    rrn: row.rrn,
    approval: row.approval,
    currency: row.currency,
    expiresAt: row.expiresAt,
    items,
  };
};

export type CheckoutPageData = Awaited<ReturnType<typeof getCheckoutPageData>>;
export type CheckoutResultData = Awaited<ReturnType<typeof getCheckoutResultData>>;
export type CheckoutStartResult = Awaited<ReturnType<typeof startCheckoutPayment>>;
export type CheckoutSnapshot = CartSnapshot;
