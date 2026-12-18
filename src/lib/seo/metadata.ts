import type { Metadata } from "next";

export function createPageMetadata(
  title: string,
  description: string,
  pathname?: string,
  noIndex = false,
): Metadata {
  return {
    title,
    description,
    ...(pathname ? { alternates: { canonical: pathname } } : {}),
    openGraph: {
      title,
      description,
      siteName: "FUTO Life",
      type: "website",
      ...(pathname ? { url: pathname } : {}),
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

export function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
