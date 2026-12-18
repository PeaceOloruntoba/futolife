import { PageShell } from "@/components/page-shell";
export default async function FriendProfilePage({ params }: { params: Promise<{ profile: string }> }) { const { profile } = await params; return <PageShell eyebrow="Community" title={profile} description="View a community member’s profile." />; }
