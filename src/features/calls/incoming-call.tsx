"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiPhoneCall, FiPhoneOff, FiVideo } from "react-icons/fi";
import { ProfileAvatar } from "@/features/chats/profile-avatar";
import { useCommunityUser } from "@/features/chats/use-community-user";
import { createClient } from "@/lib/supabase/client";
import { CallIconButton } from "./call-controls";
import { useCallTone } from "./use-call-tone";

type Incoming = { id: string; media_kind: "audio" | "video"; name: string; avatar_url: string | null };

export function IncomingCall() {
  const { user } = useCommunityUser();
  const pathname = usePathname();
  const router = useRouter();
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!user) return;
    let alive = true;
    let fetching = false;
    const poll = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const { data, error: loadError } = await createClient().rpc("get_incoming_study_call");
        if (alive && !loadError) setIncoming(data as Incoming | null);
      } finally { fetching = false; }
    };
    const initial = window.setTimeout(() => void poll(), 0);
    const timer = window.setInterval(() => void poll(), 5000);
    return () => { alive = false; window.clearTimeout(initial); window.clearInterval(timer); };
  }, [user]);
  useCallTone(Boolean(user && incoming && pathname !== `/calls/${incoming.id}`), true);
  if (!user || !incoming || pathname === `/calls/${incoming.id}`) return null;
  async function decline() {
    if (!incoming) return;
    setBusy(true); setError("");
    const { error: declineError } = await createClient().rpc("decline_study_call", { p_call_id: incoming.id });
    if (declineError) setError(declineError.message);
    else setIncoming(null);
    setBusy(false);
  }
  function answer() {
    if (!incoming) return;
    router.push(`/calls/${incoming.id}?answer=1`);
    setIncoming(null);
  }
  return <aside className="incoming-call" role="dialog" aria-label="Incoming call">
    <ProfileAvatar name={incoming.name} url={incoming.avatar_url} size={54} />
    <div className="incoming-call-info"><strong>{incoming.name}</strong><span>{incoming.media_kind === "video" ? "Incoming video call" : "Incoming audio call"}</span></div>
    <div className="incoming-call-actions">
      <CallIconButton icon={FiPhoneOff} label="Decline call" tone="end" disabled={busy} onClick={() => void decline()} />
      <CallIconButton icon={incoming.media_kind === "video" ? FiVideo : FiPhoneCall} label="Answer call" tone="answer" disabled={busy} onClick={answer} />
    </div>
    {error && <p role="alert">{error}</p>}
  </aside>;
}
