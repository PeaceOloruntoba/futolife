import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Messages",
  "View conversations with your FUTO Life friends.",
  "/community/messages",
  true,
);

export default function CommunityMessagesPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Messages"
        description="Your direct and group conversations will be organized here."
        links={[{ href: "/community", label: "Community home" }]}
      />
    </SiteFrame>
  );
}
