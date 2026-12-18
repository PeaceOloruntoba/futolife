import type { MetadataRoute } from "next";

const publicPaths = [
  "",
  "/explore",
  "/map",
  "/opportunities",
  "/articles",
  "/privacy",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({
    url: `https://futolife.app${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
