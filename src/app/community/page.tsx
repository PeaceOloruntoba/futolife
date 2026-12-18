import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Community",
  "Connect with friends and explore the FUTO Life community.",
  "/community",
  true,
);

export default function CommunityPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Community"
        description="The community experience is being reorganized into dedicated spaces for the feed, friends, messages, profiles, and notifications."
        links={[
          { href: "/community/feed", label: "Community feed" },
          { href: "/community/friends", label: "Friends" },
          { href: "/community/messages", label: "Messages" },
          { href: "/community/notifications", label: "Notifications" },
          { href: "/community/profile", label: "My profile" },
        ]}
      />
    </SiteFrame>
  );
}
