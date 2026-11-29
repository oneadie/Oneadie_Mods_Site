import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/mods/"],
        disallow: ["/vault-admin", "/vault-admin/", "/api/admin/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
