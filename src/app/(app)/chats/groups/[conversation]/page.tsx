import { PageShell } from "@/components/page-shell";
export default async function GroupChatPage({ params }: { params: Promise<{ conversation: string }> }) { const { conversation } = await params; return <PageShell eyebrow="Group chat" title={conversation} description="Catch up with your group." />; }
