import { CampusEvents } from "@/features/activities/event-screens";
export default async function Page({ params }: { params: Promise<{ event: string }> }) { const { event } = await params; return <CampusEvents eventId={event} />; }
