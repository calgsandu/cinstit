import type { MetadataRoute } from "next";

const CANONICAL_SITEMAP_URL = "https://cinstit.md/sitemap.xml";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "AhrefsBot",
        disallow: "/",
      },
      {
        userAgent: "SemrushBot",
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
    sitemap: CANONICAL_SITEMAP_URL,
  };
}
