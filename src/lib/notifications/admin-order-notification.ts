import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import {
  buildEmailShell,
  buildOrderItemsHtml,
  formatEmailDateTime,
  formatEmailMoney,
} from "./email-shell";

export type AdminOrderNotificationItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl?: string | null;
};

export type AdminOrderNotificationPayload = {
  to: string | string[];
  orderPublicId: string;
  amount: number;
  currency: string;
  paidAt: string;
  customerEmail: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  items: AdminOrderNotificationItem[];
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

export const buildAdminOrderNotificationEmail = (
  payload: AdminOrderNotificationPayload,
) => {
  const paidAtLabel = formatEmailDateTime(payload.paidAt);
  const adminOrdersUrl = `${companyProfile.websiteUrl.replace(/\/$/, "")}/admin/dashboard/comenzi`;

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

  const deliveryLines = [
    payload.delivery?.recipientName,
    payload.delivery?.phone,
    [payload.delivery?.street, payload.delivery?.city].filter(Boolean).join(", "),
    [payload.delivery?.region, payload.delivery?.postalCode, payload.delivery?.country]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);

  return {
    subject: `Comanda noua platita ${payload.orderPublicId}`,
    text: [
      `Comanda noua: ${payload.orderPublicId}`,
      `Suma: ${formatEmailMoney(payload.amount, payload.currency)}`,
      `Data achitarii: ${paidAtLabel}`,
      "",
      ...(customerLines.length > 0 ? ["Client:", ...customerLines, ""] : []),
      "Produse:",
      itemsText,
      ...(deliveryLines.length > 0 ? ["", "Date livrare:", ...deliveryLines] : []),
      "",
      `Admin: ${adminOrdersUrl}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Comanda noua",
      title: `Ai primit o comanda noua`,
      intro: `Comanda ${payload.orderPublicId} a fost achitata cu succes si este gata pentru procesare.`,
      headerMetaHtml: `
        <div style="font-size:13px;line-height:1.5;color:#8a6139;text-align:right;">
          <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Data</div>
          <div>${paidAtLabel}</div>
        </div>
      `,
      bodyHtml: `
        <div style="padding:24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;">
          <div style="font-size:18px;font-weight:800;line-height:1.2;color:#4e1f00;margin-bottom:12px;">Detalii comanda</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>ID comanda:</strong> ${payload.orderPublicId}</div>
          <div style="font-size:16px;line-height:1.8;color:#74512d;"><strong>Total:</strong> ${formatEmailMoney(payload.amount, payload.currency)}</div>
          <div style="margin-top:18px;">
            <a href="${adminOrdersUrl}" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:14px 24px;text-decoration:none;font-weight:700;font-size:14px;">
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

export const sendAdminOrderNotificationEmail = async (
  payload: AdminOrderNotificationPayload,
) => {
  const from =
    process.env.ADMIN_ORDER_NOTIFICATION_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.ADMIN_ORDER_NOTIFICATION_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();

  const message = buildAdminOrderNotificationEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
