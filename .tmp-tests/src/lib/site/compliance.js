"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentAcceptanceMarks = exports.complianceLinks = exports.companyProfile = void 0;
const readValue = (value, fallback) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : fallback;
};
exports.companyProfile = {
    siteName: readValue(process.env.SITE_NAME, "Cinstit"),
    merchantName: readValue(process.env.MERCHANT_NAME, "Cinstit"),
    legalName: readValue(process.env.COMPANY_LEGAL_NAME, "Cinstit - denumirea juridica trebuie configurata"),
    idno: readValue(process.env.COMPANY_IDNO, "IDNO de configurat"),
    legalAddress: readValue(process.env.COMPANY_LEGAL_ADDRESS, "Adresa juridica trebuie configurata"),
    supportAddress: readValue(process.env.COMPANY_SUPPORT_ADDRESS, "Strada Ciocana nr. 123, Chisinau, Moldova"),
    supportPhone: readValue(process.env.COMPANY_PHONE, "+373 60 68 38 88"),
    supportEmail: readValue(process.env.COMPANY_EMAIL, "contact@ecinstit.md"),
    supportHours: readValue(process.env.COMPANY_SUPPORT_HOURS, "Luni - Vineri, 09:00 - 18:00"),
    websiteUrl: readValue(process.env.APP_URL, "https://cinstit.md"),
};
exports.complianceLinks = {
    terms: "/termeni-si-conditii",
    privacy: "/politica-de-confidentialitate",
    shippingReturns: "/livrare-si-retur",
    contact: "/contact",
};
exports.paymentAcceptanceMarks = [
    "MAIB",
    "SIP",
    "Visa",
    "Mastercard",
    "Amex",
    "Apple Pay",
    "Google Pay",
];
