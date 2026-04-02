import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import { buildEmailShell, toAbsoluteAssetUrl } from "./email-shell";
import { buildNewsletterUnsubscribeUrl } from "./newsletter-compliance";

export type AdminNewsletterMessageInput = {
  subject: string;
  text: string;
  html: string;
};

const buildNewsletterUnsubscribeHtml = (recipientEmail: string) => `
  <div style="margin-top:18px;padding:18px 22px;border-radius:22px;background:#fffdfa;border:1px solid #eadcc8;font-size:13px;line-height:1.8;color:#8a6139;">
    Daca nu mai vrei sa primesti newsletterul, te poti
    <a href="${buildNewsletterUnsubscribeUrl(recipientEmail)}" style="color:#8a6139;text-decoration:underline;font-weight:700;">
      dezabona aici
    </a>
    sau ne poti scrie direct la ${companyProfile.supportEmail}.
  </div>
`;

const buildNewsletterUnsubscribeText = (recipientEmail: string) =>
  [
    "",
    `Dezabonare: ${buildNewsletterUnsubscribeUrl(recipientEmail)}`,
    `Sau scrie-ne direct la ${companyProfile.supportEmail}`,
  ].join("\n");

const appendNewsletterUnsubscribeFooter = (
  message: AdminNewsletterMessageInput & { recipientEmail: string },
) => ({
  html: `${message.html}${buildNewsletterUnsubscribeHtml(message.recipientEmail)}`,
  text: `${message.text}${buildNewsletterUnsubscribeText(message.recipientEmail)}`,
});

export const buildAdminNewsletterBaseEmail = () => {
  const subject = `Newsletter ${companyProfile.siteName}`;
  const heroImageUrl = toAbsoluteAssetUrl("/og-image.png");
  const previewRecipient = "client@example.com";

  return {
    subject,
    text: [
      `Salut de la ${companyProfile.siteName},`,
      "",
      "Adauga aici mesajul principal al newsletter-ului.",
      "Include pe scurt ce produs, promotie sau noutate vrei sa comunici.",
      "",
      `Website: ${companyProfile.websiteUrl}`,
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
      buildNewsletterUnsubscribeText(previewRecipient),
    ].join("\n"),
    html: buildEmailShell({
      kicker: "Newsletter",
      title: `Noutati de la ${companyProfile.siteName}`,
      intro:
        "Adauga aici introducerea scurta a newsletter-ului. Pastreaza mesajul clar, scurt si util.",
      bodyHtml: `
        <div style="overflow:hidden;border-radius:28px;border:1px solid #eadcc8;background:#fcf7ef;">
          <img src="${heroImageUrl}" alt="Hero ${companyProfile.siteName}" width="740" height="370" style="display:block;width:100%;height:auto;object-fit:cover;" />
        </div>
        <div style="margin-top:20px;padding:24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;">
          <div style="font-size:13px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#976b3f;margin:0 0 12px;">
            Mesaj principal
          </div>
          <div style="font-size:16px;line-height:1.85;color:#74512d;">
            Adauga aici continutul newsletter-ului. Poti pastra aceasta structura ca baza si sa inlocuiesti textul, imaginea sau blocurile de mai jos.
          </div>
        </div>
        <div style="margin-top:18px;padding:24px;border-radius:26px;background:#fbf4e8;border:1px solid #eadcc8;">
          <div style="font-size:17px;line-height:1.85;color:#74512d;">
            Adauga aici un highlight scurt: produs nou, selectie, promotie sau un quick update pentru clienti.
          </div>
          <div style="margin-top:20px;">
            <a href="${companyProfile.websiteUrl}" style="display:inline-block;border-radius:999px;background:#4e1f00;color:#ffffff;padding:16px 28px;text-decoration:none;font-weight:700;font-size:15px;">
              Vezi mai mult
            </a>
          </div>
        </div>
        ${buildNewsletterUnsubscribeHtml(previewRecipient)}
      `,
    }),
  };
};

export const sendAdminNewsletterEmail = async (
  input: AdminNewsletterMessageInput & { to: string },
) => {
  const from =
    process.env.NEWSLETTER_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.NEWSLETTER_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const messageWithFooter = appendNewsletterUnsubscribeFooter({
    recipientEmail: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  return sendTransactionalEmail({
    from,
    to: input.to,
    replyTo,
    subject: input.subject,
    html: messageWithFooter.html,
    text: messageWithFooter.text,
  });
};

export const sendAdminNewsletterBroadcast = async (
  input: AdminNewsletterMessageInput & { recipients: string[] },
) => {
  const normalizedRecipients = input.recipients
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  let delivered = 0;
  let notConfigured = 0;
  const failedRecipients: string[] = [];

  for (const recipient of normalizedRecipients) {
    try {
      const result = await sendAdminNewsletterEmail({
        to: recipient,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });

      if (result.delivered) {
        delivered += 1;
      } else {
        notConfigured += 1;
      }
    } catch {
      failedRecipients.push(recipient);
    }
  }

  return {
    attempted: normalizedRecipients.length,
    delivered,
    notConfigured,
    failedRecipients,
  };
};
