import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Community feed",
  "See updates and conversations from your FUTO Life community.",
  "/community/feed",
  true,
);

export default function CommunityFeedPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Community feed"
        description="A dedicated home for posts, conversations, and campus moments."
        links={[{ href: "/community", label: "Community home" }]}
      />
    </SiteFrame>
  );
}
