import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { adrese, comenzi, evenimentePlata, plati } from "@/lib/db/schema";
import { logMaibOperationalEvent } from "@/lib/payments/maib-operations";
import { serializeMaibPayloadForStorage } from "@/lib/payments/maib";
import { sendPaymentConfirmationEmail } from "@/lib/notifications/payment-confirmation";
import { sendAdminOrderNotificationEmail } from "@/lib/notifications/admin-order-notification";
import {
  sendPaymentCancelledCustomerEmail,
  sendPaymentCancelledAdminEmail,
} from "@/lib/notifications/payment-cancelled";
import {
  sendOrderPlacedAdminEmail,
  sendOrderPlacedCustomerEmail,
} from "@/lib/notifications/order-placement";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import { companyProfile } from "@/lib/site/compliance";
import {
  loadOrderLines,
  normalizeNullable,
  parseNumeric,
} from "./checkout-shared";

const buildPaymentConfirmationEventKey = (paymentId: number) =>
  `payment_confirmation_email:${paymentId}`;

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

export const sendPaymentConfirmationEmailIfNeeded = async (paymentId: number) => {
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

export const sendAdminOrderNotificationEmailIfNeeded = async (
  paymentId: number,
) => {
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

export const sendCashOnDeliveryNotificationsIfNeeded = async (
  paymentId: number,
) => {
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

// ─── Payment cancelled / failed notifications ──────────────────────────────

const buildPaymentCancelledCustomerEventKey = (paymentId: number) =>
  `payment_cancelled_customer_email:${paymentId}`;

const buildPaymentCancelledAdminEventKey = (paymentId: number) =>
  `payment_cancelled_admin_email:${paymentId}`;

const claimPaymentCancelledDispatch = async (args: {
  paymentId: number;
  providerPayId: string | null;
  orderPublicId: string;
  eventKey: string;
  emailType: string;
}) => {
  const [existing] = await db
    .select({ id: evenimentePlata.id })
    .from(evenimentePlata)
    .where(eq(evenimentePlata.eventKey, args.eventKey))
    .limit(1);

  if (!existing) {
    const [inserted] = await db
      .insert(evenimentePlata)
      .values({
        plataId: args.paymentId,
        provider: "maib",
        eventType: "notification",
        eventKey: args.eventKey,
        providerPayId: args.providerPayId,
        signatureValida: true,
        payload: serializeMaibPayloadForStorage({
          type: args.emailType,
          paymentId: args.paymentId,
          orderPublicId: args.orderPublicId,
        }),
        processingNote: `${args.emailType}_processing`,
        processedAt: sql`now()`,
      })
      .onConflictDoNothing()
      .returning({ id: evenimentePlata.id });

    if (inserted) {
      return { eventId: inserted.id };
    }
  } else if (existing) {
    const [updated] = await db
      .update(evenimentePlata)
      .set({ processingNote: `${args.emailType}_processing`, processedAt: sql`now()` })
      .where(
        and(
          eq(evenimentePlata.id, existing.id),
          eq(evenimentePlata.eventKey, args.eventKey),
        ),
      )
      .returning({ id: evenimentePlata.id });

    if (updated) {
      return { eventId: updated.id };
    }
  }

  return null;
};

export const sendPaymentCancelledNotificationsIfNeeded = async (
  paymentId: number,
) => {
  const [paymentRow] = await db
    .select({
      paymentId: plati.id,
      orderId: comenzi.id,
      orderPublicId: comenzi.publicId,
      providerPayId: plati.providerPayId,
      total: comenzi.total,
      currency: plati.currency,
      cancelledAt: plati.processedAt,
      gatewayStatusMessage: plati.gatewayStatusMessage,
      guestEmail: comenzi.emailVizitator,
      userId: comenzi.userId,
      phone: comenzi.telefon,
      recipientName: adrese.numeDestinatar,
      city: adrese.oras,
      street: adrese.strada,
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
  const cancelledAt = paymentRow.cancelledAt ?? new Date().toISOString();
  const reason = normalizeNullable(paymentRow.gatewayStatusMessage);

  // ── Customer email ──────────────────────────────────────────────────────
  if (recipientEmail) {
    const customerEventKey = buildPaymentCancelledCustomerEventKey(paymentRow.paymentId);
    const customerDispatch = await claimPaymentCancelledDispatch({
      paymentId: paymentRow.paymentId,
      providerPayId: paymentRow.providerPayId,
      orderPublicId: paymentRow.orderPublicId,
      eventKey: customerEventKey,
      emailType: "payment_cancelled_customer_email",
    });

    if (customerDispatch) {
      try {
        const delivery = await sendPaymentCancelledCustomerEmail({
          to: recipientEmail,
          orderPublicId: paymentRow.orderPublicId,
          amount: parseNumeric(paymentRow.total),
          currency: paymentRow.currency ?? "MDL",
          cancelledAt,
          reason,
          items: orderLines,
        });

        await db
          .update(evenimentePlata)
          .set({
            processingNote: delivery.delivered
              ? "payment_cancelled_customer_email_sent"
              : "payment_cancelled_customer_email_not_configured",
            processedAt: sql`now()`,
          })
          .where(eq(evenimentePlata.id, customerDispatch.eventId));

        if (!delivery.delivered) {
          logMaibOperationalEvent({
            event: "payment_cancelled_customer_email_failed",
            severity: "warn",
            meta: { paymentId, orderPublicId: paymentRow.orderPublicId, reason: "not_configured" },
          });
        } else {
          logMaibOperationalEvent({
            event: "payment_cancelled_customer_email_sent",
            meta: { paymentId, orderPublicId: paymentRow.orderPublicId },
          });
        }
      } catch (error) {
        await db
          .update(evenimentePlata)
          .set({ processingNote: "payment_cancelled_customer_email_failed", processedAt: sql`now()` })
          .where(eq(evenimentePlata.id, customerDispatch.eventId));

        logMaibOperationalEvent({
          event: "payment_cancelled_customer_email_failed",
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

  // ── Admin email ─────────────────────────────────────────────────────────
  const adminRecipients = (
    process.env.ADMIN_ORDER_NOTIFICATION_EMAIL?.trim() || companyProfile.supportEmail
  )
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (adminRecipients.length === 0) {
    return;
  }

  const adminEventKey = buildPaymentCancelledAdminEventKey(paymentRow.paymentId);
  const adminDispatch = await claimPaymentCancelledDispatch({
    paymentId: paymentRow.paymentId,
    providerPayId: paymentRow.providerPayId,
    orderPublicId: paymentRow.orderPublicId,
    eventKey: adminEventKey,
    emailType: "payment_cancelled_admin_email",
  });

  if (!adminDispatch) {
    return;
  }

  try {
    const customerEmail =
      normalizeNullable(paymentRow.guestEmail) ?? normalizeNullable(authUser?.email);
    const delivery = await sendPaymentCancelledAdminEmail({
      to: adminRecipients,
      orderPublicId: paymentRow.orderPublicId,
      amount: parseNumeric(paymentRow.total),
      currency: paymentRow.currency ?? "MDL",
      cancelledAt,
      reason,
      customerEmail,
      customerName: authUser?.name ?? paymentRow.recipientName,
      customerPhone: paymentRow.phone,
      items: orderLines,
    });

    await db
      .update(evenimentePlata)
      .set({
        processingNote: delivery.delivered
          ? "payment_cancelled_admin_email_sent"
          : "payment_cancelled_admin_email_not_configured",
        processedAt: sql`now()`,
      })
      .where(eq(evenimentePlata.id, adminDispatch.eventId));

    if (delivery.delivered) {
      logMaibOperationalEvent({
        event: "payment_cancelled_admin_email_sent",
        meta: { paymentId, orderPublicId: paymentRow.orderPublicId, recipients: adminRecipients.join(",") },
      });
    }
  } catch (error) {
    await db
      .update(evenimentePlata)
      .set({ processingNote: "payment_cancelled_admin_email_failed", processedAt: sql`now()` })
      .where(eq(evenimentePlata.id, adminDispatch.eventId));

    logMaibOperationalEvent({
      event: "payment_cancelled_admin_email_failed",
      severity: "warn",
      meta: {
        paymentId,
        orderPublicId: paymentRow.orderPublicId,
        message: error instanceof Error ? error.message : "unknown_error",
      },
    });
  }
};
