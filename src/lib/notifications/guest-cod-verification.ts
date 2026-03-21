import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import { buildEmailShell, formatEmailDateTime } from "./email-shell";

type GuestCodVerificationEmailPayload = {
  to: string;
  code: string;
  expiresAt: string;
};

export const buildGuestCodVerificationEmail = (
  payload: GuestCodVerificationEmailPayload,
) => {
  const expiresAtLabel = formatEmailDateTime(payload.expiresAt);

  return {
    subject: "Confirmare comanda ramburs",
    text: [
      "Ai cerut activarea platii la livrare pentru o comanda Cinstit.",
      `Codul tau de verificare este: ${payload.code}`,
      `Codul expira la: ${expiresAtLabel}`,
      "",
      "Daca nu ai cerut aceasta verificare, poti ignora mesajul.",
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Confirmare ramburs",
      title: "Verifica plata la livrare",
      intro:
        "Pentru a plasa o comanda cu plata la livrare, confirma adresa ta de email cu codul de mai jos.",
      bodyHtml: `
        <div style="padding:28px;border-radius:28px;background:#fffdfa;border:1px solid #eadfce;text-align:center;">
          <div style="font-size:14px;letter-spacing:0.14em;text-transform:uppercase;color:#976b3f;font-weight:700;">
            Cod de verificare
          </div>
          <div style="margin-top:14px;font-size:42px;line-height:1.1;font-weight:900;letter-spacing:0.2em;color:#4e1f00;">
            ${payload.code}
          </div>
          <div style="margin-top:14px;font-size:16px;line-height:1.7;color:#7a5631;">
            Codul expira la <strong>${expiresAtLabel}</strong>.
          </div>
        </div>
        <div style="margin-top:18px;padding:24px;border-radius:26px;background:#fcf7ef;border:1px solid #eadfce;">
          <div style="font-size:16px;line-height:1.8;color:#7a5631;">
            Daca nu ai cerut aceasta verificare, ignora mesajul. Comanda nu va fi plasata fara codul confirmat.
          </div>
        </div>
      `,
    }),
  };
};

export const sendGuestCodVerificationEmail = async (
  payload: GuestCodVerificationEmailPayload,
) => {
  const from =
    process.env.GUEST_COD_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.GUEST_COD_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();

  const message = buildGuestCodVerificationEmail(payload);
  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
