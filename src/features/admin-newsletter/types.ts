export type AdminNewsletterSubscriber = {
  id: number;
  email: string;
  subscribedAt: string | null;
  createdAt: string | null;
  welcomeEmailSentAt: string | null;
  unsubscribedAt: string | null;
  unsubscribeSource: string | null;
  consentSource: string | null;
  consentTextVersion: string | null;
};
