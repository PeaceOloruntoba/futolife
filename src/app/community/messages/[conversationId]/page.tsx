import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Conversation",
  "Private conversation in the FUTO Life community.",
  undefined,
  true,
);

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return (
    <SiteFrame>
      <PagePlaceholder
        title="Conversation"
        description={`Conversation ${conversationId} will open in the redesigned messaging experience.`}
        links={[{ href: "/community/messages", label: "All messages" }]}
      />
    </SiteFrame>
  );
}
