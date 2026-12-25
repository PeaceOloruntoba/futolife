"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiPhoneCall, FiVideo } from "react-icons/fi";
import { CallIconButton } from "@/features/calls/call-controls";
import { useRouter } from "next/navigation";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";

type Member = { id: string; name: string; avatar_url: string | null; sharing_enabled: boolean; today_minutes: number | null; focus_active: boolean | null };
type Squad = { id: string; name: string; members: Member[]; active_focus: { id: string; started_at: string } | null };
type FocusState = { squads: Squad[] };
function parse(value: unknown): FocusState { if (!value || typeof value !== "object") return { squads: [] }; const squads = (value as { squads?: unknown }).squads; return { squads: Array.isArray(squads) ? squads as Squad[] : [] }; }

export function FocusRoom({ session }: { session: string }) {
  const router = useRouter();
  const client = useMemo(() => createClient(), []);
  const [state, setState] = useState<FocusState>({ squads: [] });
  const [squadId, setSquadId] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [calling, setCalling] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const squad = state.squads.find(item => item.id === squadId) || null;
  const activeFocus = squad?.active_focus || null;
  const elapsed = activeFocus ? Math.max(0, Math.floor((clock - new Date(activeFocus.started_at).getTime()) / 1000)) : 0;
  const time = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const refresh = useCallback(async () => {
    const { data, error: loadError } = await client.rpc("get_study_together_state");
    if (loadError) setError(loadError.message);
    else {
      const next = parse(data); setState(next);
      setSquadId(current => {
        const active = next.squads.find(item => item.active_focus);
        return active?.id || (next.squads.some(item => item.id === current) ? current : next.squads[0]?.id || "");
      });
    }
    setLoading(false);
  }, [client]);
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);
  useEffect(() => {
    const clockTimer = window.setInterval(() => setClock(Date.now()), 1000);
    const refreshTimer = window.setInterval(() => void refresh(), 15_000);
    return () => { window.clearInterval(clockTimer); window.clearInterval(refreshTimer); };
  }, [refresh]);

  async function action(fn: "start_study_focus" | "finish_study_focus", args: Record<string, string>) {
    setBusy(true); setError(""); setNotice("");
    const { error: actionError } = await client.rpc(fn, args);
    if (actionError) setError(actionError.message);
    else { setNotice(fn === "start_study_focus" ? "Focus session started." : "Focus minutes saved."); await refresh(); }
    setBusy(false);
  }
  async function startCall(kind: "audio" | "video") {
    if (!squad) return;
    setBusy(true); setCalling(kind); setError("");
    const { data, error: callError } = await client.rpc("start_study_squad_call", { p_squad_id: squad.id, p_media_kind: kind });
    if (callError) setError(callError.message);
    else { void dispatchNotificationPush("call_invite", String(data)); router.push(`/calls/${data}?start=1`); }
    setBusy(false); setCalling("");
  }
  const title = session === "new" ? "Focus session" : session.replaceAll("-", " ").toUpperCase();
  return <main className="community-page hub-page hub-subpage focus-page">
    <CampusBrand /><CommunityHeading eyebrow="Night Library  /  Focus session" title={title} action={<Link className="community-secondary" href="/hub/squads">Study squad</Link>} />
    {error && <p className="squad-feedback squad-error" role="alert">{error}</p>}{notice && <p className="squad-feedback squad-success" role="status">{notice}</p>}
    {loading ? <LoadingState label="Loading your focus session" /> : !state.squads.length ? <section className="community-card call-invitation"><h2>Join a study squad first</h2><p>Focus time and group calls are saved to your squad.</p><Link className="community-primary" href="/hub/squads">Open Study squad →</Link></section> : <div className="focus-layout">
      <section className="community-card focus-session-card">
        <p className="community-kicker">Server-timed focus</p>
        <label className="squad-select-label">Study squad<select value={squad?.id || ""} onChange={event => setSquadId(event.target.value)}>{state.squads.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <div className="focus-session-clock">{activeFocus ? time : "25:00"}</div>
        <p>{activeFocus ? "Your session is being timed on the server. You can leave and come back." : "Start when you’re ready. Focus time counts toward your squad’s weekly minutes."}</p>
        {activeFocus ? <button className="community-primary" disabled={busy} onClick={() => void action("finish_study_focus", { p_session_id: activeFocus.id })}>Finish session</button> : <button className="community-primary" disabled={busy || !squad} onClick={() => squad && void action("start_study_focus", { p_squad_id: squad.id })}>Start focus session</button>}
        {squad && <div className="focus-call-actions"><p className="community-kicker">Study together</p><CallIconButton icon={FiPhoneCall} label="Start audio call" disabled={busy} onClick={() => void startCall("audio")} /><CallIconButton icon={FiVideo} label="Start video call" disabled={busy} onClick={() => void startCall("video")} />{calling && <span role="status">Opening call…</span>}</div>}
      </section>
      <aside className="community-card focus-members"><p className="community-kicker">{squad?.name || "Squad"} / Members</p><h2>Studying together</h2>
        {squad?.members.map(member => <div className="focus-live-member" key={member.id}><Avatar name={member.name} avatarUrl={member.avatar_url} size={52} /><span><strong>{member.name}</strong><small>{member.focus_active ? "● Focus session active" : member.today_minutes === null ? "Progress private" : `${member.today_minutes} min today`}</small></span></div>)}
      </aside>
    </div>}
  </main>;
}
