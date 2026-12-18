import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/auth", "/onboarding", "/chats", "/me"] }, sitemap: "https://futolife.app/sitemap.xml" };
}
