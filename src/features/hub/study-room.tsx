"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FiPhoneCall, FiVideo } from "react-icons/fi";
import { CallIconButton } from "@/features/calls/call-controls";
import { CampusBrand, CommunityHeading } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";
import { useCommunityUser } from "@/features/chats/use-community-user";
import { roomError, type StudyRoomDetail } from "./room-types";

export function StudyRoom({ roomId }: { roomId: string }) {
  const router = useRouter();
  const { user } = useCommunityUser();
  const [room, setRoom] = useState<StudyRoomDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const { data, error: loadError } = await createClient().rpc("get_study_room", { p_room_id: roomId });
      if (loadError) throw loadError;
      setRoom(data as StudyRoomDetail | null);
    } catch (cause) { setError(roomError(cause, "Could not load the room.")); }
    finally { setLoading(false); }
  }, [roomId]);
  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 15000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [load]);
  async function action(kind: "join" | "leave" | "close" | "audio" | "video") {
    setBusy(kind); setError("");
    try {
      const client = createClient();
      if (kind === "audio" || kind === "video") {
        const { data, error: callError } = await client.rpc("create_room_study_call", { p_room_id: roomId, p_media_kind: kind });
        if (callError) throw callError;
        void dispatchNotificationPush("call_invite", String(data));
        router.push(`/calls/${data}?start=1`);
        return;
      }
      const { error: actionError } = await client.rpc(`${kind}_study_room`, { p_room_id: roomId });
      if (actionError) throw actionError;
      if (kind === "close") { router.push("/hub"); return; }
      await load();
    } catch (cause) { setError(roomError(cause, "Could not update the room.")); }
    finally { setBusy(""); }
  }
  const owner = Boolean(user && room?.owner_id === user.id);
  return <main className="community-page hub-page hub-subpage">
    <CampusBrand /><CommunityHeading eyebrow="Night Library / Study room" title={room?.title || "Study room"}
      description={room ? `${room.department} · ${room.level} level` : undefined}
      action={<Link className="community-secondary" href="/hub">← Night Library</Link>} />
    {error && <p role="alert" className="squad-error">{error}</p>}
    {loading ? <LoadingState label="Loading room" /> : !room ? <p>Room unavailable or closed.</p> :
      <section className="community-card squad-onboarding room-form">
        <p className="community-kicker">{room.course_code || "Study room"}</p>
        <h2>Students · {room.members.length}/{room.max_students}</h2>
        {room.members.map(member => <p key={member.id}>{member.name}{member.id === room.owner_id ? " · Creator" : ""}</p>)}
        {!room.joined ? <button className="community-primary" disabled={Boolean(busy) || room.members.length >= room.max_students}
          onClick={() => void action("join")}>{busy === "join" ? "Joining…" : room.members.length >= room.max_students ? "Room full" : "Join room →"}</button> : <>
          <div className="squad-call-actions">
            {room.active_call_id ? <CallIconButton icon={FiPhoneCall} label="Join active call" disabled={Boolean(busy)} onClick={() => void action("video")} /> : <>
              <CallIconButton icon={FiPhoneCall} label="Start audio call" disabled={Boolean(busy)} onClick={() => void action("audio")} />
              <CallIconButton icon={FiVideo} label="Start video call" disabled={Boolean(busy)} onClick={() => void action("video")} />
            </>}
            {(busy === "audio" || busy === "video") && <span role="status">Opening call…</span>}
          </div>
          <p>Calls support up to 12 students at a time.</p>
          <button className="community-secondary" disabled={Boolean(busy)} onClick={() => {
            if (!owner || window.confirm("Close this room for everyone?")) void action(owner ? "close" : "leave");
          }}>{busy === "close" || busy === "leave" ? "Updating…" : owner ? "Close room" : "Leave room"}</button>
        </>}
      </section>}
  </main>;
}
