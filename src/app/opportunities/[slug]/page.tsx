import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata, titleFromSlug } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title = titleFromSlug(slug) || "Opportunity";
  return createPageMetadata(
    title,
    "Review opportunity details, eligibility, and application information.",
    `/opportunities/${slug}`,
  );
}

export default async function OpportunityPage({ params }: Props) {
  const { slug } = await params;
  const title = titleFromSlug(slug) || "Opportunity";
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="FUTO LIFE · OPPORTUNITIES"
        title={title}
        description="Opportunity details and application tracking will be connected to the existing published listings."
        links={[{ href: "/opportunities", label: "All opportunities" }]}
      />
    </SiteFrame>
  );
}
