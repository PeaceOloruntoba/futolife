import { PageShell } from "@/components/page-shell";
export default async function OpportunityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <PageShell
      eyebrow="Opportunity"
      title={slug.replaceAll("-", " ")}
      description="Opportunity details will load from the verified publishing backend."
    />
  );
}
