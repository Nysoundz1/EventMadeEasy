import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/events", "/portfolio", "/book", "/policy", "/privacy", "/terms"],
      disallow: ["/admin", "/kiosk", "/api"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
