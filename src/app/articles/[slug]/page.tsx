import { PageShell } from "@/components/page-shell";
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <PageShell
      eyebrow="FUTO Life story"
      title={slug.replaceAll("-", " ")}
      description="Article content will load from the publishing backend."
    />
  );
}
