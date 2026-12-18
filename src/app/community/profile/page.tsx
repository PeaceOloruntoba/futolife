import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "My profile",
  "View and manage your FUTO Life profile.",
  "/community/profile",
  true,
);

export default function CommunityProfilePage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        title="My profile"
        description="Your profile details and account preferences will be available here."
        links={[{ href: "/community", label: "Community home" }]}
      />
    </SiteFrame>
  );
}
