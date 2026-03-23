const readValue = (value: string | undefined, fallback: string) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
};

export const companyProfile = {
  siteName: readValue(process.env.SITE_NAME, "Cinstit"),
  merchantName: readValue(process.env.MERCHANT_NAME, "Cinstit"),
  legalName: readValue(
    process.env.COMPANY_LEGAL_NAME,
    "CINSTIT GRUP S.R.L.",
  ),
  idno: readValue(process.env.COMPANY_IDNO, "1025600015330"),
  legalAddress: readValue(
    process.env.COMPANY_LEGAL_ADDRESS,
    "Bd. Moscova 14, ap. 15, mun. Chișinău",
  ),
  supportAddress: readValue(
    process.env.COMPANY_SUPPORT_ADDRESS,
    "Bd. Moscova 14, ap. 15, mun. Chișinău",
  ),
  supportPhone: readValue(process.env.COMPANY_PHONE, "+373 60 071 032"),
  supportEmail: readValue(process.env.COMPANY_EMAIL, "cinstitmoldova@gmail.com"),
  supportHours: readValue(process.env.COMPANY_SUPPORT_HOURS, "Luni - Vineri, 09:00 - 18:00"),
  websiteUrl: readValue(process.env.APP_URL, "https://cinstit.md"),
} as const;

export const complianceLinks = {
  terms: "/termeni-si-conditii",
  privacy: "/politica-de-confidentialitate",
  shippingReturns: "/livrare-si-retur",
  contact: "/contact",
} as const;

export const paymentAcceptanceMarks = [
  "MAIB",
  "Visa",
  "Mastercard",
  "Amex",
  "Apple Pay",
  "Google Pay",
] as const;
