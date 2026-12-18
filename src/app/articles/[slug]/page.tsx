import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata, titleFromSlug } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title = titleFromSlug(slug) || "FUTO Life story";
  return createPageMetadata(
    title,
    "Read practical guides and stories from the FUTO Life community.",
    `/articles/${slug}`,
  );
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const title = titleFromSlug(slug) || "Story";
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="THE FUTO LIFE EDIT"
        title={title}
        description="This story page is part of the redesign route shell. Its content and publishing workflow will be connected after the new screens are defined."
        links={[{ href: "/articles", label: "All guides and stories" }]}
      />
    </SiteFrame>
  );
}
