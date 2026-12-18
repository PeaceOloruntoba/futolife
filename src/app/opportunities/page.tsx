import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Opportunities",
  "Discover scholarships, internships, fellowships, jobs, grants, and training opportunities.",
  "/opportunities",
);

export default function OpportunitiesPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="FUTO LIFE · OPPORTUNITIES"
        title="Find your next opportunity."
        description="The opportunities directory and submission flow will be restored against the existing publishing data."
        links={[
          { href: "/articles", label: "Guides and stories" },
          { href: "/opportunities/submit", label: "Submit an opportunity" },
        ]}
      />
    </SiteFrame>
  );
}
