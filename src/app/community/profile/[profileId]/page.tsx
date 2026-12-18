import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Student profile",
  "View a profile in the FUTO Life community.",
  undefined,
  true,
);

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Student profile"
        description={`Profile ${profileId} will be shown in the redesigned community experience.`}
        links={[{ href: "/community", label: "Community home" }]}
      />
    </SiteFrame>
  );
}
