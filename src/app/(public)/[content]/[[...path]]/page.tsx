import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";

const content: Record<string, { title: string; description: string }> = {
  opportunities: { title: "Opportunities", description: "Discover scholarships, internships, jobs, grants, and more." },
  "opportunities/[slug]": { title: "Opportunity details", description: "Review this opportunity and its application details." },
  articles: { title: "Articles & guides", description: "Stories, practical guides, and useful information for your next step." },
  "articles/[slug]": { title: "Article", description: "Read the full story from FUTO Life." },
  privacy: { title: "Privacy", description: "How FUTO Life handles account information and activity." },
  terms: { title: "Terms of use", description: "Terms for using FUTO Life." },
};

export default async function PublicContentPage({ params }: { params: Promise<{ content: string; path?: string[] }> }) {
  const { content: section, path = [] } = await params;
  const key = [section, ...(path.length ? ["[slug]"] : [])].join("/");
  const page = content[key];
  if (!page) notFound();
  return <PageShell eyebrow="FUTO Life" title={page.title} description={page.description} />;
}
