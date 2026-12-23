import { CallRoom } from "@/features/calls/call-room";
export const metadata = { title: "FUTO Life call" };
export default async function Page({ params }: { params: Promise<{ callId: string }> }) { const { callId } = await params; return <CallRoom callId={callId} />; }
