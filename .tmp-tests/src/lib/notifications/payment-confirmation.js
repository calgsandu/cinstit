"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPaymentConfirmationEmail = exports.buildPaymentConfirmationEmail = void 0;
const compliance_1 = require("../site/compliance");
const formatMoney = (value, currency) => new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
}).format(value);
const formatDateTime = (value) => new Date(value).toLocaleString("ro-RO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
});
const buildPaymentConfirmationEmail = (payload) => {
    const paidAtLabel = formatDateTime(payload.paidAt);
    const itemsHtml = payload.items
        .map((item) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ece5d7;">${item.name}</td>
          <td style="padding:10px 0;border-bottom:1px solid #ece5d7;text-align:center;">${item.quantity}</td>
          <td style="padding:10px 0;border-bottom:1px solid #ece5d7;text-align:right;">${formatMoney(item.lineTotal, payload.currency)}</td>
        </tr>
      `)
        .join("");
    const itemsText = payload.items
        .map((item) => `- ${item.name} x ${item.quantity} = ${formatMoney(item.lineTotal, payload.currency)}`)
        .join("\n");
    return {
        subject: `Confirmare plata comanda ${payload.orderPublicId}`,
        text: [
            `Comanda: ${payload.orderPublicId}`,
            `Comerciant: ${compliance_1.companyProfile.merchantName}`,
            `Website: ${compliance_1.companyProfile.siteName}`,
            `Suma: ${formatMoney(payload.amount, payload.currency)}`,
            `Data achitarii: ${paidAtLabel}`,
            "",
            "Produse:",
            itemsText,
            "",
            `Suport: ${compliance_1.companyProfile.supportEmail} | ${compliance_1.companyProfile.supportPhone}`,
        ].join("\n"),
        html: `
      <div style="background:#f8f4e1;padding:32px 16px;font-family:Arial,sans-serif;color:#4e1f00;">
        <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #ece5d7;border-radius:24px;overflow:hidden;">
          <div style="padding:28px 32px;background:linear-gradient(135deg,#feb917,#fff3c7);">
            <p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;opacity:.75;">
              Confirmare plata
            </p>
            <h1 style="margin:0;font-size:32px;line-height:1.05;">Comanda ${payload.orderPublicId} a fost achitata</h1>
          </div>
          <div style="padding:28px 32px;">
            <p style="margin:0 0 18px;font-size:16px;line-height:1.7;">
              Plata a fost confirmata server-side prin ${compliance_1.companyProfile.merchantName}. Mai jos ai sumarul principal al tranzactiei.
            </p>
            <div style="display:grid;gap:12px;margin-bottom:24px;">
              <div><strong>Comerciant:</strong> ${compliance_1.companyProfile.merchantName}</div>
              <div><strong>Website:</strong> ${compliance_1.companyProfile.siteName}</div>
              <div><strong>Suma:</strong> ${formatMoney(payload.amount, payload.currency)}</div>
              <div><strong>Data achitarii:</strong> ${paidAtLabel}</div>
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <thead>
                <tr>
                  <th style="text-align:left;padding-bottom:10px;border-bottom:2px solid #d7c4ab;">Produs</th>
                  <th style="text-align:center;padding-bottom:10px;border-bottom:2px solid #d7c4ab;">Cantitate</th>
                  <th style="text-align:right;padding-bottom:10px;border-bottom:2px solid #d7c4ab;">Total</th>
                </tr>
              </thead>
              <tbody>${itemsHtml}</tbody>
            </table>
            <p style="margin:24px 0 0;font-size:14px;line-height:1.7;color:#74512d;">
              Daca ai nevoie de ajutor, ne poti scrie la ${compliance_1.companyProfile.supportEmail} sau ne poti suna la ${compliance_1.companyProfile.supportPhone}.
            </p>
          </div>
        </div>
      </div>
    `,
    };
};
exports.buildPaymentConfirmationEmail = buildPaymentConfirmationEmail;
const sendPaymentConfirmationEmail = async (payload) => {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
    const replyTo = process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
    if (!apiKey || !from) {
        return {
            delivered: false,
            reason: "not_configured",
        };
    }
    const message = (0, exports.buildPaymentConfirmationEmail)(payload);
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({
            from,
            to: [payload.to],
            reply_to: replyTo ? [replyTo] : undefined,
            subject: message.subject,
            html: message.html,
            text: message.text,
        }),
        cache: "no-store",
    });
    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Payment confirmation email failed with status ${response.status}: ${body}`);
    }
    return {
        delivered: true,
        reason: "sent",
    };
};
exports.sendPaymentConfirmationEmail = sendPaymentConfirmationEmail;
