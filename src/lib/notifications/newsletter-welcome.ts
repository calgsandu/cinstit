import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import { buildEmailShell } from "./email-shell";
import { buildNewsletterUnsubscribeUrl } from "./newsletter-compliance";

export type NewsletterWelcomePayload = {
  to: string;
};

export const buildNewsletterWelcomeEmail = (
  payload: NewsletterWelcomePayload,
) => {
  const unsubscribeUrl = buildNewsletterUnsubscribeUrl(payload.to);

  return {
  subject: `Bine ai venit in newsletter-ul ${companyProfile.siteName}`,
  text: [
    "Salut!",
    "",
    `Te-ai abonat cu succes la newsletter-ul ${companyProfile.siteName}.`,
    "Iti vom trimite ocazional produse noi, oferte si selectii utile.",
    "",
    `${companyProfile.siteName} este magazinul nostru online unde selectam produse bune, utile si corect prezentate, fara zgomot inutil.`,
    "In newsletter vei primi in principal noutati relevante, promotii reale si recomandari scurte.",
    "",
    `Website: ${companyProfile.websiteUrl}`,
    `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    `Abonare: ${payload.to}`,
    "",
    `Dezabonare: ${unsubscribeUrl}`,
  ].join("\n"),
  html: buildEmailShell({
    kicker: "Newsletter",
    title: `Bine ai venit la ${companyProfile.siteName}`,
    intro:
      "Te-ai abonat cu succes. Iti vom trimite ocazional produse noi, promotii si selectii utile.",
    bodyHtml: `
      <div style="margin-top:18px;padding:18px 22px;border-radius:22px;background:#fcf7ef;border:1px solid #eadcc8;font-size:14px;line-height:1.8;color:#8a6139;">
        Abonat ca <strong>${payload.to}</strong> pe <a href="${companyProfile.websiteUrl}" style="color:#8a6139;text-decoration:underline;">${companyProfile.siteName}</a>.
      </div>
      <div style="margin-top:18px;padding:22px 24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;">
        <div style="font-size:13px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#976b3f;margin:0 0 12px;">
          Despre ${companyProfile.siteName}
        </div>
        <div style="font-size:16px;line-height:1.8;color:#74512d;">
          <div style="margin-bottom:10px;">
            ${companyProfile.siteName} este magazinul nostru online construit in jurul unei idei simple: produse bune, explicate clar si selectate cu mai mult filtru.
          </div>
          <div style="margin-bottom:10px;">
            Nu vrem sa trimitem emailuri doar ca sa trimitem emailuri. Newsletterul ramane scurt si merge direct la ce conteaza: noutati relevante, promotii reale si recomandari utile.
          </div>
          <div>
            Daca apare ceva care merita atentia ta, vei afla primul. Daca nu, nu iti incarcam inbox-ul inutil.
          </div>
        </div>
      </div>
      <div style="margin-top:24px;padding:24px;border-radius:26px;background:#fbf4e8;border:1px solid #eadcc8;">
        <div style="font-size:17px;line-height:1.9;color:#74512d;">
          Vei primi doar mesaje scurte si utile: noutati, reduceri bune si produse care merita vazute.
        </div>
        <div style="margin-top:20px;">
          <a href="${companyProfile.websiteUrl}" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:16px 28px;text-decoration:none;font-weight:700;font-size:15px;">
            Vezi noutatile
          </a>
        </div>
      </div>
      <div style="margin-top:18px;padding:20px 22px;border-radius:22px;background:#fcf7ef;border:1px solid #eadcc8;font-size:14px;line-height:1.8;color:#8a6139;">
        Ai nevoie de ajutor? Ne poti scrie la <a href="mailto:${companyProfile.supportEmail}" style="color:#8a6139;text-decoration:underline;font-weight:700;">${companyProfile.supportEmail}</a> sau ne poti suna la ${companyProfile.supportPhone}.
      </div>
      <div style="margin-top:18px;padding:20px 22px;border-radius:22px;background:#fffdfa;border:1px solid #eadcc8;font-size:14px;line-height:1.8;color:#8a6139;">
        Daca nu mai vrei sa primesti newsletterul, te poti <a href="${unsubscribeUrl}" style="color:#8a6139;text-decoration:underline;font-weight:700;">dezabona aici</a> sau ne poti scrie direct la ${companyProfile.supportEmail}.
      </div>
    `,
  }),
  };
};

export const sendNewsletterWelcomeEmail = async (
  payload: NewsletterWelcomePayload,
) => {
  const from =
    process.env.NEWSLETTER_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.NEWSLETTER_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildNewsletterWelcomeEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
