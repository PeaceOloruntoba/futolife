import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Notifications",
  "Review updates from your FUTO Life account and community.",
  "/community/notifications",
  true,
);

export default function CommunityNotificationsPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Notifications"
        description="Friend requests, reactions, and account updates will be organized here."
        links={[{ href: "/community", label: "Community home" }]}
      />
    </SiteFrame>
  );
}
