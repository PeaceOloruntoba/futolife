import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Friends",
  "Find and manage your friends in the FUTO Life community.",
  "/community/friends",
  true,
);

export default function CommunityFriendsPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Friends"
        description="Student discovery, friend requests, and your accepted connections."
        links={[{ href: "/community", label: "Community home" }]}
      />
    </SiteFrame>
  );
}
