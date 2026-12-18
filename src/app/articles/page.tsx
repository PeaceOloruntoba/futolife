import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Guides and stories",
  "Application guides, career development, and stories from FUTO students and alumni.",
  "/articles",
);

export default function ArticlesPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="THE FUTO LIFE EDIT"
        title="Ideas for what comes next."
        description="Application guides, career advice, and stories from students and alumni will live here."
        links={[{ href: "/opportunities", label: "Browse opportunities" }]}
      />
    </SiteFrame>
  );
}
