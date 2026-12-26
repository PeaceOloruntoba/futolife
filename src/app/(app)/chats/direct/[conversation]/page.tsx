import { ChatScreen } from "@/features/chats/chat-screen";
export default async function Page({ params }: { params: Promise<{ conversation: string }> }) { const { conversation } = await params; return <ChatScreen conversation={conversation} kind="direct" />; }
