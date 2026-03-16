import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import { buildEmailShell } from "./email-shell";

export type AccountWelcomePayload = {
  to: string;
  name?: string | null;
};

const buildGreeting = (name?: string | null) => {
  const trimmed = name?.trim();
  if (!trimmed) return "Salut!";
  const firstName = trimmed.split(/\s+/)[0];
  return `Salut, ${firstName}!`;
};

export const buildAccountWelcomeEmail = (payload: AccountWelcomePayload) => ({
  subject: `Contul tau ${companyProfile.siteName} este gata`,
  text: [
    buildGreeting(payload.name),
    "",
    `Contul tau ${companyProfile.siteName} a fost creat cu succes.`,
    "Acum poti salva adrese, urmari comenzile si finaliza mai rapid checkout-ul.",
    "",
    `Website: ${companyProfile.websiteUrl}`,
    `Email cont: ${payload.to}`,
    `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
  ].join("\n"),
  html: buildEmailShell({
    kicker: "Cont nou",
    title: `Bine ai venit la ${companyProfile.siteName}`,
    intro:
      "Contul tau a fost creat cu succes. De acum poti comanda mai rapid, salva adrese si urmari istoricul comenzilor dintr-un singur loc.",
    bodyHtml: `
      <div style="margin-top:18px;padding:18px 22px;border-radius:22px;background:#fcf7ef;border:1px solid #eadcc8;font-size:15px;line-height:1.8;color:#8a6139;">
        <strong>${buildGreeting(payload.name)}</strong><br />
        Ai folosit adresa <strong>${payload.to}</strong> pentru noul tau cont ${companyProfile.siteName}.
      </div>
      <div style="margin-top:18px;padding:24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;">
        <div style="font-size:13px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#976b3f;margin:0 0 12px;">
          Ce poti face acum
        </div>
        <div style="font-size:16px;line-height:1.8;color:#74512d;">
          <div style="margin-bottom:10px;">Salvezi adrese de livrare si finalizezi checkout-ul mai rapid.</div>
          <div style="margin-bottom:10px;">Vezi istoricul comenzilor si statusul lor din cont.</div>
          <div>Pastrezi produsele favorite si selectiile importante intr-un singur loc.</div>
        </div>
      </div>
      <div style="margin-top:24px;padding:24px;border-radius:26px;background:#fbf4e8;border:1px solid #eadcc8;">
        <div style="font-size:17px;line-height:1.9;color:#74512d;">
          Daca vrei sa continui direct, poti intra in contul tau si vedea comenzile, adresele si produsele salvate.
        </div>
        <div style="margin-top:20px;">
          <a href="${companyProfile.websiteUrl}/account" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:16px 28px;text-decoration:none;font-weight:700;font-size:15px;">
            Deschide contul meu
          </a>
        </div>
      </div>
    `,
  }),
});

export const sendAccountWelcomeEmail = async (payload: AccountWelcomePayload) => {
  const from =
    process.env.ACCOUNT_WELCOME_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.ACCOUNT_WELCOME_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildAccountWelcomeEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
