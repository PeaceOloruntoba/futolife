import { FocusRoom } from "@/features/hub/focus-room";
export default async function Page({ params }: { params: Promise<{ session: string }> }) { const { session } = await params; return <FocusRoom session={session} />; }
