import type { MetadataRoute } from "next";
import { companyProfile } from "@/lib/site/compliance";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "AhrefsBot",
        disallow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/dashboard",
          "/api/",
          "/cart",
          "/checkout",
          "/account",
          "/wishlist",
          "/auth/",
        ],
      },
    ],
    sitemap: `${companyProfile.websiteUrl}/sitemap.xml`,
  };
}
