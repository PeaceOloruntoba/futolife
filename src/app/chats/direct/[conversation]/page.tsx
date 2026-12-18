import { PageShell } from "@/components/page-shell";
export default async function DirectChatPage({ params }: { params: Promise<{ conversation: string }> }) { const { conversation } = await params; return <PageShell eyebrow="Direct chat" title={conversation} description="Continue your private conversation." />; }
