import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import { buildEmailShell, formatEmailDateTime } from "./email-shell";

export type GameRewardEmailPayload = {
  to: string;
  name?: string | null;
  cod: string;
  rewardLabel: string;
  expiraLa: string;
};

const buildGreeting = (name?: string | null) => {
  const trimmed = name?.trim();
  if (!trimmed) return "Felicitări!";
  const firstName = trimmed.split(/\s+/)[0];
  return `Felicitări, ${firstName}!`;
};

export const buildGameRewardEmail = (payload: GameRewardEmailPayload) => ({
  subject: `Premiul tău Flappy Cinstit: ${payload.cod}`,
  text: [
    buildGreeting(payload.name),
    "",
    `Ai câștigat: ${payload.rewardLabel}.`,
    `Cod promoțional: ${payload.cod}`,
    `Valabil până la: ${formatEmailDateTime(payload.expiraLa)}`,
    "",
    "Folosește codul la checkout pentru a-l aplica pe comanda ta.",
    `Îl găsești oricând în contul tău: ${companyProfile.websiteUrl}/account?tab=rewards`,
    "",
    `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
  ].join("\n"),
  html: buildEmailShell({
    kicker: "Premiu câștigat",
    title: "Ai câștigat un premiu!",
    intro:
      "Felicitări pentru scorul tău la Flappy Cinstit. Mai jos e codul promoțional — îl folosești la checkout.",
    bodyHtml: `
      <div style="margin-top:18px;padding:24px;border-radius:26px;background:#fffdfa;border:1px solid #eadcc8;text-align:center;">
        <div style="font-size:13px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#976b3f;margin:0 0 10px;">
          ${payload.rewardLabel}
        </div>
        <div style="font-size:30px;font-weight:800;letter-spacing:0.12em;color:#4e1f00;font-family:'Courier New',monospace;">
          ${payload.cod}
        </div>
        <div style="margin-top:10px;font-size:14px;color:#8a6139;">
          Valabil până la ${formatEmailDateTime(payload.expiraLa)}
        </div>
      </div>
      <div style="margin-top:18px;padding:18px 22px;border-radius:22px;background:#fcf7ef;border:1px solid #eadcc8;font-size:15px;line-height:1.8;color:#74512d;">
        Aplici codul la checkout. Îl regăsești oricând în
        <a href="${companyProfile.websiteUrl}/account?tab=rewards" style="color:#4e1f00;font-weight:700;">contul tău › Premiile mele</a>.
      </div>
    `,
  }),
});

export const sendGameRewardEmail = async (payload: GameRewardEmailPayload) => {
  const from =
    process.env.ACCOUNT_WELCOME_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.ACCOUNT_WELCOME_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();
  const message = buildGameRewardEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
