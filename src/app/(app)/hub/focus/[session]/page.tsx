import { PageShell } from "@/components/page-shell";
export default async function FocusRoomPage({ params }: { params: Promise<{ session: string }> }) { const { session } = await params; return <PageShell eyebrow="Focus session" title={session.replaceAll("-", " ")} description="Join your group in a focused study room." />; }
