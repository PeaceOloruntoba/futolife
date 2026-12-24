import { StudyRoom } from "@/features/hub/study-room";
export default async function Page({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return <StudyRoom roomId={roomId} />;
}
