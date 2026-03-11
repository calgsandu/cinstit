import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import {
  buildEmailShell,
  buildOrderItemsHtml,
  formatEmailDateTime,
  formatEmailMoney,
} from "./email-shell";

export type RefundConfirmationItem = {
  name: string;
  quantity: number;
  lineTotal: number;
  imageUrl?: string | null;
};

export type RefundConfirmationPayload = {
  to: string;
  orderPublicId: string;
  refundAmount: number;
  currency: string;
  refundedAt: string;
  items: RefundConfirmationItem[];
};

export const buildRefundConfirmationEmail = (
  payload: RefundConfirmationPayload,
) => {
  const refundedAtLabel = formatEmailDateTime(payload.refundedAt);

  const itemsText = payload.items
    .map(
      (item) =>
        `- ${item.name} x ${item.quantity} = ${formatEmailMoney(item.lineTotal, payload.currency)}`,
    )
    .join("\n");

  return {
    subject: `Confirmare rambursare comanda ${payload.orderPublicId}`,
    text: [
      `Comanda: ${payload.orderPublicId}`,
      `Comerciant: ${companyProfile.merchantName}`,
      `Suma rambursata: ${formatEmailMoney(payload.refundAmount, payload.currency)}`,
      `Data rambursarii: ${refundedAtLabel}`,
      "",
      "Produse:",
      itemsText,
      "",
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Confirmare rambursare",
      title: `Comanda ${payload.orderPublicId} a fost rambursata`,
      intro: `Rambursarea a fost confirmata prin ${companyProfile.merchantName}. Mai jos ai sumarul operatiunii.`,
      bodyHtml: `
        <div style="display:grid;gap:12px;padding:24px;border-radius:26px;background:#ffffff;border:1px solid #eadcc8;">
          <div><strong>Comerciant:</strong> ${companyProfile.merchantName}</div>
          <div><strong>Suma rambursata:</strong> ${formatEmailMoney(payload.refundAmount, payload.currency)}</div>
          <div><strong>Data rambursarii:</strong> ${refundedAtLabel}</div>
        </div>
        ${buildOrderItemsHtml({
          items: payload.items,
          currency: payload.currency,
        })}
      `,
    }),
  };
};

export const sendRefundConfirmationEmail = async (
  payload: RefundConfirmationPayload,
) => {
  const from =
    process.env.REFUND_CONFIRMATION_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.REFUND_CONFIRMATION_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();

  const message = buildRefundConfirmationEmail(payload);
  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
