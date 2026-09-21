import { companyProfile } from "../site/compliance";
import { sendTransactionalEmail } from "../server/resend";
import { buildEmailShell } from "./email-shell";

/**
 * Pana la migrarea pe Postgres self-hosted, emailul de resetare era trimis de
 * serviciul gazduit Neon Auth. Acum Better Auth ruleaza la noi, deci il trimitem
 * tot noi, prin Resend, ca pe orice alt email tranzactional.
 */

type PasswordResetEmailPayload = {
  to: string;
  resetUrl: string;
  name?: string | null;
};

export const buildPasswordResetEmail = (payload: PasswordResetEmailPayload) => {
  const greeting = payload.name?.trim()
    ? `Salut, ${payload.name.trim()}!`
    : "Salut!";

  return {
    subject: "Resetarea parolei Cinstit",
    text: [
      greeting,
      "Ai cerut resetarea parolei pentru contul tau Cinstit.",
      "Deschide linkul de mai jos ca sa alegi o parola noua:",
      payload.resetUrl,
      "",
      "Linkul expira in 15 minute si poate fi folosit o singura data.",
      "Daca nu ai cerut resetarea, ignora mesajul — parola ramane neschimbata.",
      `Suport: ${companyProfile.supportEmail} | ${companyProfile.supportPhone}`,
    ].join("\n"),
    html: buildEmailShell({
      title: "Reseteaza-ti parola",
      intro:
        "Ai cerut o parola noua pentru contul tau Cinstit. Apasa butonul de mai jos ca sa o alegi.",
      bodyHtml: `
        <div style="padding:28px;border-radius:28px;background:#fffdfa;border:1px solid #eadfce;text-align:center;">
          <a href="${payload.resetUrl}" style="display:inline-block;padding:16px 32px;border-radius:999px;background:#4e1f00;color:#fdf8ef;font-size:17px;font-weight:800;text-decoration:none;">
            Alege o parola noua
          </a>
          <div style="margin-top:18px;font-size:15px;line-height:1.7;color:#7a5631;">
            Linkul expira in <strong>15 minute</strong> si poate fi folosit o singura data.
          </div>
        </div>
        <div style="margin-top:18px;padding:24px;border-radius:26px;background:#fcf7ef;border:1px solid #eadfce;">
          <div style="font-size:16px;line-height:1.8;color:#7a5631;">
            Daca nu ai cerut tu resetarea, ignora mesajul. Parola actuala ramane valabila.
          </div>
        </div>
      `,
    }),
  };
};

export const sendPasswordResetEmail = async (
  payload: PasswordResetEmailPayload,
) => {
  const from =
    process.env.PASSWORD_RESET_FROM_EMAIL?.trim() ||
    process.env.ACCOUNT_WELCOME_FROM_EMAIL?.trim() ||
    process.env.PAYMENT_CONFIRMATION_FROM_EMAIL?.trim();
  const replyTo =
    process.env.PASSWORD_RESET_REPLY_TO?.trim() ||
    process.env.ACCOUNT_WELCOME_REPLY_TO?.trim() ||
    process.env.PAYMENT_CONFIRMATION_REPLY_TO?.trim();

  const message = buildPasswordResetEmail(payload);

  return sendTransactionalEmail({
    from,
    to: payload.to,
    replyTo,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
};
