import { FocusRoom } from "@/features/hub/focus-room";
import { CallRoom } from "@/features/calls/call-room";
export default async function Page({ params }: { params: Promise<{ session: string }> }) {
  const { session } = await params;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session)
    ? <CallRoom callId={session} /> : <FocusRoom session={session} />;
}
