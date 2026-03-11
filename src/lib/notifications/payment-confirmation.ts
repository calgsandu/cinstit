import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import {
  buildEmailShell,
  buildOrderItemsHtml,
  formatEmailDateTime,
  formatEmailMoney,
} from "./email-shell";

export type PaymentConfirmationItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl?: string | null;
};

export type PaymentConfirmationPayload = {
  to: string;
  orderPublicId: string;
  amount: number;
  currency: string;
  paidAt: string;
  items: PaymentConfirmationItem[];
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

export const buildPaymentConfirmationEmail = (
  payload: PaymentConfirmationPayload,
) => {
  const paidAtLabel = formatEmailDateTime(payload.paidAt);

  const itemsText = payload.items
    .map(
      (item) =>
        `- ${item.name} x ${item.quantity} = ${formatEmailMoney(item.lineTotal, payload.currency)}`,
    )
    .join("\n");

  const deliveryLines = [
    payload.delivery?.recipientName,
    payload.delivery?.phone,
    [payload.delivery?.street, payload.delivery?.city].filter(Boolean).join(", "),
    [payload.delivery?.region, payload.delivery?.postalCode, payload.delivery?.country]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);

  return {
    subject: `Confirmare plata comanda ${payload.orderPublicId}`,
    text: [
      `Comanda: ${payload.orderPublicId}`,
      `Comerciant: ${companyProfile.merchantName}`,
      `Website: ${companyProfile.siteName}`,
      `Suma: ${formatEmailMoney(payload.amount, payload.currency)}`,
      `Data achitarii: ${paidAtLabel}`,
      "",
      "Produse:",
      itemsText,
      ...(deliveryLines.length > 0 ? ["", "Date livrare:", ...deliveryLines] : []),
      "",
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Confirmare plata",
      title: `Comanda ${payload.orderPublicId} a fost achitata`,
      intro: `Plata a fost confirmata prin ${companyProfile.merchantName}. Mai jos ai sumarul tranzactiei.`,
      headerMetaHtml: `
        <div style="font-size:13px;line-height:1.5;color:#8a6139;text-align:right;">
          <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Data</div>
          <div>${paidAtLabel}</div>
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
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
            <tr>
              <td valign="middle" style="font-size:22px;font-weight:800;line-height:1.2;">Suma totala</td>
              <td valign="middle" align="right" style="font-size:34px;font-weight:800;line-height:1.1;white-space:nowrap;">
                ${formatEmailMoney(payload.amount, payload.currency)}
              </td>
            </tr>
          </table>
        </div>
      `,
    }),
  };
};

export const sendPaymentConfirmationEmail = async (
  payload: PaymentConfirmationPayload,
) => {
  const from = process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo = process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();

  const message = buildPaymentConfirmationEmail(payload);
  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
