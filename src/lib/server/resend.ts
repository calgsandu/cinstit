import { Resend, type CreateEmailOptions } from "resend";

type EmailRecipient = string | string[];

type SendTransactionalEmailArgs = {
  from: string | undefined;
  to: EmailRecipient;
  subject: string;
  html?: string;
  text?: string;
  replyTo?: EmailRecipient;
};

type SendTransactionalEmailResult =
  | {
      delivered: true;
      reason: "sent";
      id: string | null;
    }
  | {
      delivered: false;
      reason: "not_configured";
    };

let resendClient: Resend | null | undefined;

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  if (resendClient === undefined) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
};

const normalizeRecipients = (value: EmailRecipient) =>
  (Array.isArray(value) ? value : [value]).map((entry) => entry.trim()).filter(Boolean);

export const sendTransactionalEmail = async (
  args: SendTransactionalEmailArgs,
): Promise<SendTransactionalEmailResult> => {
  const client = getResendClient();
  const from = args.from?.trim();
  const to = normalizeRecipients(args.to);
  const replyTo = args.replyTo ? normalizeRecipients(args.replyTo) : undefined;

  if (!client || !from || to.length === 0) {
    return {
      delivered: false,
      reason: "not_configured",
    };
  }

  if (!args.html && !args.text) {
    throw new Error("Resend email requires html or text content.");
  }

  let payload: CreateEmailOptions;

  if (args.html && args.text) {
    payload = {
      from,
      to,
      subject: args.subject,
      ...(replyTo ? { replyTo } : {}),
      html: args.html,
      text: args.text,
    };
  } else if (args.html) {
    payload = {
      from,
      to,
      subject: args.subject,
      ...(replyTo ? { replyTo } : {}),
      html: args.html,
    };
  } else {
    payload = {
      from,
      to,
      subject: args.subject,
      ...(replyTo ? { replyTo } : {}),
      text: args.text!,
    };
  }

  const { data, error } = await client.emails.send(payload);

  if (error) {
    throw new Error(`Resend email failed: ${error.message}`);
  }

  return {
    delivered: true,
    reason: "sent",
    id: data?.id ?? null,
  };
};
