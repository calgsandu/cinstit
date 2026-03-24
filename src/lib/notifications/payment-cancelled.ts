import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import {
  buildEmailShell,
  buildOrderItemsHtml,
  formatEmailDateTime,
  formatEmailMoney,
} from "./email-shell";

export type PaymentCancelledItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl?: string | null;
};

export type PaymentCancelledCustomerPayload = {
  to: string;
  orderPublicId: string;
  amount: number;
  currency: string;
  cancelledAt: string;
  reason?: string | null;
  items: PaymentCancelledItem[];
};

export type PaymentCancelledAdminPayload = {
  to: string | string[];
  orderPublicId: string;
  amount: number;
  currency: string;
  cancelledAt: string;
  reason?: string | null;
  customerEmail: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  items: PaymentCancelledItem[];
};

export const buildPaymentCancelledCustomerEmail = (
  payload: PaymentCancelledCustomerPayload,
) => {
  const cancelledAtLabel = formatEmailDateTime(payload.cancelledAt);
  const itemsText = payload.items
    .map(
      (item) =>
        `- ${item.name} x ${item.quantity} = ${formatEmailMoney(item.lineTotal, payload.currency)}`,
    )
    .join("\n");

  return {
    subject: `Plata pentru comanda ${payload.orderPublicId} nu a reusit`,
    text: [
      `Comanda: ${payload.orderPublicId}`,
      `Suma: ${formatEmailMoney(payload.amount, payload.currency)}`,
      `Data: ${cancelledAtLabel}`,
      ...(payload.reason ? [`Motiv: ${payload.reason}`] : []),
      "",
      "Produse:",
      itemsText,
      "",
      "Poti incerca din nou plasand o noua comanda pe site.",
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Plata nereusita",
      title: `Plata pentru comanda ${payload.orderPublicId} nu a reusit`,
      intro: `Din pacate, plata pentru comanda ta nu a putut fi procesata. Poti incerca din nou direct pe site.`,
      headerMetaHtml: `
        <div style="font-size:13px;line-height:1.5;color:#8a6139;text-align:right;">
          <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Data</div>
          <div>${cancelledAtLabel}</div>
        </div>
      `,
      bodyHtml: `
        <div style="padding:24px;border-radius:26px;background:#fff5f5;border:1px solid #fcd5d5;">
          <div style="font-size:18px;font-weight:800;line-height:1.2;color:#c0392b;margin-bottom:8px;">Plata nu a fost efectuata</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>Comanda:</strong> ${payload.orderPublicId}</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>Suma:</strong> ${formatEmailMoney(payload.amount, payload.currency)}</div>
          ${payload.reason ? `<div style="font-size:15px;line-height:1.8;color:#8a6139;margin-top:8px;">Motiv: ${payload.reason}</div>` : ""}
        </div>
        ${buildOrderItemsHtml({ items: payload.items, currency: payload.currency })}
        <div style="margin-top:18px;padding:20px 24px;border-radius:26px;background:#fcf7ef;border:1px solid #eadcc8;font-size:16px;line-height:1.8;color:#74512d;">
          Daca doresti sa finalizezi comanda, te rugam sa incerci din nou de pe site sau sa ne contactezi.
          <div style="margin-top:12px;">
            <a href="${companyProfile.websiteUrl}" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:12px 22px;text-decoration:none;font-weight:700;font-size:14px;">
              Incearca din nou
            </a>
          </div>
        </div>
      `,
    }),
  };
};

export const buildPaymentCancelledAdminEmail = (
  payload: PaymentCancelledAdminPayload,
) => {
  const cancelledAtLabel = formatEmailDateTime(payload.cancelledAt);
  const adminOrdersUrl = `${companyProfile.websiteUrl.replace(/\/$/, "")}/dashboard/comenzi`;

  const itemsText = payload.items
    .map(
      (item) =>
        `- ${item.name} x ${item.quantity} = ${formatEmailMoney(item.lineTotal, payload.currency)}`,
    )
    .join("\n");

  const customerLines = [
    payload.customerName,
    payload.customerEmail,
    payload.customerPhone,
  ].filter(Boolean);

  return {
    subject: `Plata anulata comanda ${payload.orderPublicId}`,
    text: [
      `Comanda: ${payload.orderPublicId}`,
      `Suma: ${formatEmailMoney(payload.amount, payload.currency)}`,
      `Data: ${cancelledAtLabel}`,
      ...(payload.reason ? [`Motiv: ${payload.reason}`] : []),
      "",
      ...(customerLines.length > 0 ? ["Client:", ...customerLines, ""] : []),
      "Produse:",
      itemsText,
      "",
      `Admin: ${adminOrdersUrl}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Plata anulata",
      title: `Plata pentru comanda ${payload.orderPublicId} a esuat`,
      intro: `Plata nu a putut fi procesata. Comanda a fost marcata ca anulata.`,
      headerMetaHtml: `
        <div style="font-size:13px;line-height:1.5;color:#8a6139;text-align:right;">
          <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Data</div>
          <div>${cancelledAtLabel}</div>
        </div>
      `,
      bodyHtml: `
        <div style="padding:24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;">
          <div style="font-size:18px;font-weight:800;line-height:1.2;color:#4e1f00;margin-bottom:12px;">Detalii comanda</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>ID comanda:</strong> ${payload.orderPublicId}</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>Suma:</strong> ${formatEmailMoney(payload.amount, payload.currency)}</div>
          ${payload.reason ? `<div style="font-size:15px;line-height:1.8;color:#c0392b;margin-top:4px;"><strong>Motiv:</strong> ${payload.reason}</div>` : ""}
          <div style="margin-top:14px;">
            <a href="${adminOrdersUrl}" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:12px 20px;text-decoration:none;font-weight:700;font-size:14px;">
              Vezi in admin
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
        ${buildOrderItemsHtml({ items: payload.items, currency: payload.currency })}
      `,
    }),
  };
};

export const sendPaymentCancelledCustomerEmail = async (
  payload: PaymentCancelledCustomerPayload,
) => {
  const from = process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo = process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildPaymentCancelledCustomerEmail(payload);
  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};

export const sendPaymentCancelledAdminEmail = async (
  payload: PaymentCancelledAdminPayload,
) => {
  const from =
    process.env.ADMIN_ORDER_NOTIFICATION_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.ADMIN_ORDER_NOTIFICATION_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildPaymentCancelledAdminEmail(payload);
  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
