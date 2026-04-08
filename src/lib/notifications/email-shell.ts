import { companyProfile } from "../site/compliance";
import { getCloudinaryPresetImageUrl } from "../utils/cloudinary-image";

const emailLogoUrl =
  process.env.EMAIL_LOGO_URL?.trim() ||
  `${companyProfile.websiteUrl.replace(/\/$/, "")}/logo.png`;
const emailLogoDisplayUrl = getCloudinaryPresetImageUrl(emailLogoUrl, "adminThumb");

export const toAbsoluteAssetUrl = (value: string) => {
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const normalizedPath = value.startsWith("/") ? value : `/${value}`;
  return `${companyProfile.websiteUrl.replace(/\/$/, "")}${normalizedPath}`;
};

export const formatEmailMoney = (value: number, currency: string) =>
  new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export const formatEmailDateTime = (value: string) =>
  new Date(value).toLocaleString("ro-RO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const buildEmailShell = (args: {
  kicker: string;
  title: string;
  intro: string;
  headerMetaHtml?: string;
  bodyHtml: string;
}) => `
  <div style="background:#f8f3ea;padding:40px 16px;font-family:Arial,sans-serif;color:#4e1f00;">
    <div style="max-width:820px;margin:0 auto;background:#fffdfa;border:1px solid #eadfce;border-radius:34px;overflow:hidden;box-shadow:0 30px 70px -50px rgba(78,31,0,0.28);">
      <div style="position:relative;padding:32px 40px 30px;background:#fcf7ef;border-bottom:1px solid #f1e6d8;">
        <div style="margin-bottom:22px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
            <tr>
              <td valign="middle">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                  <tr>
                    <td valign="middle" style="padding-right:12px;">
                      <img src="${toAbsoluteAssetUrl(emailLogoDisplayUrl)}" alt="${companyProfile.siteName}" width="72" height="72" style="display:block;width:72px;max-width:72px;height:auto;object-fit:contain;" />
                    </td>
                    <td valign="middle">
                      <div style="font-size:28px;line-height:1.1;font-weight:800;color:#4e1f00;">Cinstit</div>
                    </td>
                  </tr>
                </table>
              </td>
              <td valign="middle" align="right">
                ${args.headerMetaHtml ?? ""}
              </td>
            </tr>
          </table>
        </div>
        <p style="margin:0 0 10px;font-size:13px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#976b3f;">
          ${args.kicker}
        </p>
        <h1 style="margin:0 0 12px;font-size:42px;line-height:1.06;color:#4e1f00;font-weight:800;">${args.title}</h1>
        <p style="margin:0;max-width:620px;font-size:18px;line-height:1.7;color:#7a5631;">${args.intro}</p>
      </div>
      <div style="padding:30px 40px 34px;">
        ${args.bodyHtml}
        <div style="margin-top:28px;padding-top:20px;border-top:1px solid #f1e6d8;font-size:15px;line-height:1.8;color:#8a6139;">
          Ai nevoie de ajutor? ${companyProfile.supportEmail} | ${companyProfile.supportPhone}
        </div>
      </div>
    </div>
  </div>
`;

export const buildOrderItemsHtml = (args: {
  items: Array<{
    name: string;
    quantity: number;
    lineTotal: number;
    imageUrl?: string | null;
  }>;
  currency: string;
}) =>
  `
    <div style="margin-top:22px;">
      ${args.items
        .map((item) => {
          const imageUrl = item.imageUrl
            ? toAbsoluteAssetUrl(getCloudinaryPresetImageUrl(item.imageUrl, "emailThumb"))
            : toAbsoluteAssetUrl("/logoresized.png");

          return `
            <div style="padding:18px;border-radius:24px;background:#fffdfa;border:1px solid #eadfce;margin-top:14px;box-shadow:0 16px 36px -34px rgba(78,31,0,0.28);">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
                <tr>
                  <td width="120" valign="top" style="padding-right:16px;">
                    <div style="width:104px;height:104px;border-radius:24px;overflow:hidden;background:#ffffff;border:1px solid #eadcc8;padding:8px;box-sizing:border-box;">
                      <img src="${imageUrl}" alt="${item.name}" width="88" height="88" style="display:block;width:88px;height:88px;object-fit:contain;object-position:center;margin:0 auto;" />
                    </div>
                  </td>
                  <td valign="top">
                    <div style="font-size:18px;font-weight:800;line-height:1.3;color:#4e1f00;margin-bottom:8px;">${item.name}</div>
                    <div style="font-size:16px;line-height:1.7;color:#8a6139;margin-bottom:6px;">Cantitate: ${item.quantity}</div>
                    <div style="font-size:22px;font-weight:800;line-height:1.2;color:#4e1f00;">${formatEmailMoney(item.lineTotal, args.currency)}</div>
                  </td>
                </tr>
              </table>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
