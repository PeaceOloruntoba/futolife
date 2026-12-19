import { PageShell } from "@/components/page-shell";
export const metadata = {
  title: "Articles & guides",
  description: "Stories and practical guides from FUTO Life.",
};
export default function ArticlesPage() {
  return (
    <PageShell
      eyebrow="FUTO Life"
      title="Articles & guides"
      description="Stories, practical guides, and useful information for your next step."
    />
  );
}
