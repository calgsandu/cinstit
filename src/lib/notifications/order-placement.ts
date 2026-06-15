import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import {
  buildEmailShell,
  buildOrderItemsHtml,
  formatEmailDateTime,
  formatEmailMoney,
} from "./email-shell";

export type OrderPlacementItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl?: string | null;
};

export type OrderPlacementPayload = {
  to: string | string[];
  orderPublicId: string;
  amount: number;
  currency: string;
  createdAt: string;
  customerEmail?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  items: OrderPlacementItem[];
  delivery?: {
    recipientName?: string | null;
    phone?: string | null;
    city?: string | null;
    street?: string | null;
    region?: string | null;
    postalCode?: string | null;
    country?: string | null;
  };
};

const buildDeliveryLines = (payload: OrderPlacementPayload) =>
  [
    payload.delivery?.recipientName,
    payload.delivery?.phone,
    [payload.delivery?.street, payload.delivery?.city].filter(Boolean).join(", "),
    [payload.delivery?.region, payload.delivery?.postalCode, payload.delivery?.country]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);

export const buildOrderPlacedCustomerEmail = (payload: OrderPlacementPayload) => {
  const createdAtLabel = formatEmailDateTime(payload.createdAt);
  const deliveryLines = buildDeliveryLines(payload);
  const isFreeOrder = payload.amount <= 0;
  const paymentLabel = isFreeOrder ? "Comandă gratuită" : "Plata la livrare";

  return {
    subject: `Comanda ${payload.orderPublicId} a fost înregistrată`,
    text: [
      `Comanda: ${payload.orderPublicId}`,
      `Total: ${formatEmailMoney(payload.amount, payload.currency)}`,
      `Data: ${createdAtLabel}`,
      isFreeOrder ? "Tip comandă: comandă gratuită" : "Metoda de plata: la livrare",
      "",
      ...(deliveryLines.length > 0 ? ["Date livrare:", ...deliveryLines, ""] : []),
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Comanda înregistrată",
      title: `Comanda ${payload.orderPublicId} a fost înregistrată`,
      intro: isFreeOrder
        ? "Am primit comanda ta gratuită. Nu ai nimic de achitat, iar noi vom continua pregătirea ei."
        : "Am primit comanda ta. Plata va fi efectuată la livrare, iar noi vom continua pregătirea ei.",
      headerMetaHtml: `
        <div style="font-size:13px;line-height:1.5;color:#8a6139;text-align:right;">
          <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Data</div>
          <div>${createdAtLabel}</div>
        </div>
      `,
      bodyHtml: `
        ${buildOrderItemsHtml({
          items: payload.items,
          currency: payload.currency,
        })}
        ${
          deliveryLines.length > 0
            ? `
              <div style="margin-top:18px;padding:24px;border-radius:26px;background:#ffffff;border:1px solid #eadcc8;">
                <div style="font-size:18px;font-weight:800;line-height:1.2;color:#4e1f00;margin-bottom:12px;">Date de livrare</div>
                ${deliveryLines
                  .map(
                    (line) =>
                      `<div style="font-size:16px;line-height:1.8;color:#74512d;">${line}</div>`,
                  )
                  .join("")}
              </div>
            `
            : ""
        }
        <div style="margin-top:18px;padding:24px 28px;border-radius:26px;background:#4e1f00;color:#fff8ec;">
          <div style="font-size:16px;line-height:1.7;">Metoda de plată</div>
          <div style="font-size:26px;font-weight:800;line-height:1.2;">${paymentLabel}</div>
          <div style="margin-top:12px;font-size:18px;line-height:1.6;">Total: ${formatEmailMoney(payload.amount, payload.currency)}</div>
        </div>
      `,
    }),
  };
};

export const buildOrderPlacedAdminEmail = (payload: OrderPlacementPayload) => {
  const createdAtLabel = formatEmailDateTime(payload.createdAt);
  const adminOrdersUrl = `${companyProfile.websiteUrl.replace(/\/$/, "")}/admin/dashboard/comenzi`;
  const isFreeOrder = payload.amount <= 0;
  const paymentLabel = isFreeOrder ? "comandă gratuită" : "plata la livrare";
  const customerLines = [
    payload.customerName,
    payload.customerEmail,
    payload.customerPhone,
  ].filter(Boolean);
  const deliveryLines = buildDeliveryLines(payload);

  return {
    subject: isFreeOrder
      ? `Comandă nouă gratuită ${payload.orderPublicId}`
      : `Comandă nouă la livrare ${payload.orderPublicId}`,
    text: [
      `Comanda noua: ${payload.orderPublicId}`,
      `Total: ${formatEmailMoney(payload.amount, payload.currency)}`,
      `Data: ${createdAtLabel}`,
      isFreeOrder ? "Tip comandă: comandă gratuită" : "Metoda de plata: la livrare",
      "",
      ...(customerLines.length > 0 ? ["Client:", ...customerLines, ""] : []),
      ...(deliveryLines.length > 0 ? ["Date livrare:", ...deliveryLines, ""] : []),
      `Admin: ${adminOrdersUrl}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Comandă nouă",
      title: "Ai primit o comandă nouă",
      intro: isFreeOrder
        ? "Comanda gratuită a fost plasată și este gata pentru procesare internă."
        : "Comanda a fost plasată cu plata la livrare și este gata pentru procesare internă.",
      headerMetaHtml: `
        <div style="font-size:13px;line-height:1.5;color:#8a6139;text-align:right;">
          <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Data</div>
          <div>${createdAtLabel}</div>
        </div>
      `,
      bodyHtml: `
        <div style="padding:24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;">
          <div style="font-size:18px;font-weight:800;line-height:1.2;color:#4e1f00;margin-bottom:12px;">Detalii comandă</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>ID comandă:</strong> ${payload.orderPublicId}</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>Total:</strong> ${formatEmailMoney(payload.amount, payload.currency)}</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>Metoda de plată:</strong> ${paymentLabel}</div>
          <div style="margin-top:18px;">
            <a href="${adminOrdersUrl}" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:14px 24px;text-decoration:none;font-weight:700;font-size:14px;">
              Vezi în admin
            </a>
          </div>
        </div>
        ${
          customerLines.length > 0
            ? `
              <div style="margin-top:18px;padding:24px;border-radius:26px;background:#ffffff;border:1px solid #eadcc8;">
                <div style="font-size:18px;font-weight:800;line-height:1.2;color:#4e1f00;margin-bottom:12px;">Date client</div>
                ${customerLines
                  .map(
                    (line) =>
                      `<div style="font-size:16px;line-height:1.8;color:#74512d;">${line}</div>`,
                  )
                  .join("")}
              </div>
            `
            : ""
        }
        ${buildOrderItemsHtml({
          items: payload.items,
          currency: payload.currency,
        })}
        ${
          deliveryLines.length > 0
            ? `
              <div style="margin-top:18px;padding:24px;border-radius:26px;background:#ffffff;border:1px solid #eadcc8;">
                <div style="font-size:18px;font-weight:800;line-height:1.2;color:#4e1f00;margin-bottom:12px;">Date livrare</div>
                ${deliveryLines
                  .map(
                    (line) =>
                      `<div style="font-size:16px;line-height:1.8;color:#74512d;">${line}</div>`,
                  )
                  .join("")}
              </div>
            `
            : ""
        }
      `,
    }),
  };
};

export const sendOrderPlacedCustomerEmail = async (payload: OrderPlacementPayload) => {
  const from = process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo = process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildOrderPlacedCustomerEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};

export const sendOrderPlacedAdminEmail = async (payload: OrderPlacementPayload) => {
  const from =
    process.env.ADMIN_ORDER_NOTIFICATION_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.ADMIN_ORDER_NOTIFICATION_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildOrderPlacedAdminEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
