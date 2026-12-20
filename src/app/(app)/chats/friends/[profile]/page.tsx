import { FriendsScreen } from "@/features/chats/friends-screen";
export default async function Page({ params }: { params: Promise<{ profile: string }> }) { const { profile } = await params; return <FriendsScreen mode="profile" profile={profile} />; }
