"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiPhoneCall, FiVideo } from "react-icons/fi";
import { CallIconButton } from "@/features/calls/call-controls";
import { createClient } from "@/lib/supabase/client";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";
import { Avatar, CampusBrand, CommunityHeading, Toggle } from "@/features/community/ui";

type Member = { id: string; name: string; avatar_url: string | null; sharing_enabled: boolean; is_owner: boolean; today_minutes: number | null; week_minutes: number | null; focus_active: boolean | null };
type Goal = { id: string; title: string; done_by_me: boolean; done_count: number; created_by: string };
type Squad = { id: string; name: string; description: string; invite_code: string; is_owner: boolean; sharing_enabled: boolean; members: Member[]; goals: Goal[]; active_focus: { id: string; started_at: string } | null };
type SquadState = { squads: Squad[]; current_profile_id: string | null };
type JoinRequest = { id: string; squad_id: string; squad_name: string; profile_id: string; display_name: string; created_at: string };
function parseState(value: unknown): SquadState {
  if (!value || typeof value !== "object") return { squads: [], current_profile_id: null };
  const raw = value as { squads?: unknown; current_profile_id?: unknown };
  return { squads: Array.isArray(raw.squads) ? raw.squads as Squad[] : [], current_profile_id: typeof raw.current_profile_id === "string" ? raw.current_profile_id : null };
}

export function StudySquad() {
  const client = useMemo(() => createClient(), []);
  const router = useRouter();
  const [state, setState] = useState<SquadState>({ squads: [], current_profile_id: null });
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [calling, setCalling] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [newName, setNewName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const squad = state.squads.find(item => item.id === selectedId) || null;
  const activeFocus = state.squads.find(item => item.active_focus)?.active_focus || null;

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await client.rpc("get_study_together_state");
    if (queryError) setError(queryError.message);
    else {
      const next = parseState(data);
      setState(next);
      setSelectedId(current => {
        const activeSquad = next.squads.find(item => item.active_focus);
        return activeSquad?.id || (next.squads.some(item => item.id === current) ? current : next.squads[0]?.id || "");
      });
    }
    const { data: requests, error: requestsError } = await client.rpc("get_study_squad_join_requests");
    if (!requestsError && Array.isArray(requests)) setJoinRequests(requests as JoinRequest[]);
    setLoading(false);
  }, [client]);
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);
  useEffect(() => {
    if (!activeFocus) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeFocus]);

  const mutate = async (rpc: string, args: Record<string, unknown>, success: string) => {
    setBusy(true); setError(""); setNotice("");
    const { error: actionError } = await client.rpc(rpc, args);
    if (actionError) setError(actionError.message);
    else {
      setNotice(success);
      if (rpc === "nudge_study_squad_member") void dispatchNotificationPush("study_nudge", String(args.p_squad_id), String(args.p_profile_id));
      if (rpc === "review_study_squad_join_request") void dispatchNotificationPush("squad_join_approved", String(args.p_request_id));
      await refresh();
    }
    setBusy(false);
  };
  const createSquad = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    const { data, error: actionError } = await client.rpc("create_study_squad", { p_name: newName, p_description: "" });
    if (actionError) setError(actionError.message);
    else { setNewName(""); setSelectedId(String(data)); setNotice("Your squad is ready."); await refresh(); }
    setBusy(false);
  };
  const joinSquad = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const { data, error: actionError } = await client.rpc("join_study_squad", { p_invite_code: inviteCode.trim().toUpperCase() });
    if (actionError) setError(actionError.message);
    else { setInviteCode(""); setNotice("Join request sent. The squad owner must approve it."); void dispatchNotificationPush("squad_join_request", String(data)); await refresh(); }
    setBusy(false);
  };
  const addGoal = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!squad) return;
    await mutate("create_study_squad_goal", { p_squad_id: squad.id, p_title: newGoal, p_due_on: null }, "Shared goal added.");
    setNewGoal("");
  };
  const startCall = async (mediaKind: "audio" | "video") => {
    if (!squad) return;
    setBusy(true); setCalling(mediaKind); setError("");
    const { data, error: callError } = await client.rpc("start_study_squad_call", { p_squad_id: squad.id, p_media_kind: mediaKind });
    if (callError) setError(callError.message);
    else { void dispatchNotificationPush("call_invite", String(data)); router.push(`/calls/${data}?start=1`); }
    setBusy(false); setCalling("");
  };
  const focusSeconds = activeFocus ? Math.max(0, Math.floor((clock - new Date(activeFocus.started_at).getTime()) / 1000)) : 0;
  const duration = `${String(Math.floor(focusSeconds / 60)).padStart(2, "0")}:${String(focusSeconds % 60).padStart(2, "0")}`;

  return <main className="community-page hub-page hub-subpage">
    <CampusBrand /><CommunityHeading eyebrow="Night Library  /  Study squad" title="Study squad" description="Small goals. Stronger streaks." action={<Link className="community-secondary" href="/hub">← Night Library</Link>} />
    {(error || notice) && <p className={error ? "squad-feedback squad-error" : "squad-feedback squad-success"} role={error ? "alert" : "status"}>{error || notice}</p>}
    {loading && !state.squads.length ? <LoadingState label="Loading your squad" /> : <div className="squad-layout">
      <section className="community-card squad-members">
        <p className="community-kicker">{squad?.name || "Study together"}</p><h2>Your squad</h2>
        {state.squads.length > 1 && <label className="squad-select-label">Switch squad<select value={squad?.id || ""} onChange={event => setSelectedId(event.target.value)}>{state.squads.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        {!squad ? <div className="squad-onboarding"><p>Start a study circle or join one with an invite code.</p><form onSubmit={createSquad}><label>Squad name<input value={newName} onChange={event => setNewName(event.target.value)} minLength={2} maxLength={60} required /></label><button className="community-primary" disabled={busy}>Create squad</button></form><form onSubmit={joinSquad}><label>Invite code<input value={inviteCode} onChange={event => setInviteCode(event.target.value.toUpperCase())} minLength={8} maxLength={8} required /></label><button className="community-secondary" disabled={busy}>Join squad</button></form></div> : <>
          <Toggle label="Share focus & minutes" checked={squad.sharing_enabled} onChange={enabled => void mutate("set_study_squad_sharing", { p_squad_id: squad.id, p_enabled: enabled }, enabled ? "Progress sharing is on." : "Progress sharing is off.")} />
          <p className="squad-note">Opt-in: shares your study minutes with this squad.</p>
          <div className="squad-invite"><span>Invite code <strong>{squad.invite_code}</strong></span><button className="community-secondary" onClick={async () => { try { await navigator.clipboard.writeText(squad.invite_code); setNotice("Invite code copied."); } catch { setNotice(`Invite code: ${squad.invite_code}`); } }}>Copy</button></div>
          {squad.is_owner && joinRequests.filter(request => request.squad_id === squad.id).map(request => <div className="squad-join-request" key={request.id}><span><strong>{request.display_name}</strong> wants to join</span><button className="community-primary" disabled={busy} onClick={() => void mutate("review_study_squad_join_request", { p_request_id: request.id, p_approve: true }, "Member approved.")}>Approve</button><button className="community-secondary" disabled={busy} onClick={() => void mutate("review_study_squad_join_request", { p_request_id: request.id, p_approve: false }, "Request declined.")}>Decline</button></div>)}
          {squad.members.map(member => <div className="squad-member" data-own={member.id === state.current_profile_id} key={member.id}><Avatar name={member.name} avatarUrl={member.avatar_url} size={69} /><span><strong>{member.name}{member.is_owner ? " · Owner" : ""}</strong><small>{member.focus_active ? "● Studying now" : member.today_minutes === null ? "Progress private" : `${member.today_minutes} min today`}</small></span>
            {member.id !== state.current_profile_id && <button className="community-secondary" disabled={busy} onClick={() => void mutate("nudge_study_squad_member", { p_squad_id: squad.id, p_profile_id: member.id }, "Study nudge sent.")}>Nudge</button>}
          </div>)}
          <details className="squad-manage"><summary>Create or join another squad</summary><form onSubmit={createSquad}><label>Squad name<input value={newName} onChange={event => setNewName(event.target.value)} minLength={2} maxLength={60} required /></label><button className="community-primary" disabled={busy}>Create squad</button></form><form onSubmit={joinSquad}><label>Invite code<input value={inviteCode} onChange={event => setInviteCode(event.target.value.toUpperCase())} minLength={8} maxLength={8} required /></label><button className="community-secondary" disabled={busy}>Join squad</button></form></details>
          <button className="community-secondary squad-leave" disabled={busy} onClick={() => {
            if (squad.is_owner) {
              if (window.confirm(`Disband ${squad.name}? This removes its goals and focus history.`)) void mutate("disband_study_squad", { p_squad_id: squad.id }, "Squad disbanded.");
            } else void mutate("leave_study_squad", { p_squad_id: squad.id }, "You left the squad.");
          }}>{squad.is_owner ? "Disband squad" : "Leave squad"}</button>
        </>}
      </section>
      <section className="community-card squad-goals">
        <p className="community-kicker">Today’s goals</p>
        {squad ? <><form className="squad-goal-form" onSubmit={addGoal}><input aria-label="Add a shared goal" placeholder="Add a squad goal…" value={newGoal} onChange={event => setNewGoal(event.target.value)} minLength={2} maxLength={160} required /><button className="community-primary" disabled={busy}>Add</button></form>
          {squad.goals.length ? squad.goals.map(goal => <label className="squad-goal" key={goal.id}><input type="checkbox" checked={goal.done_by_me} disabled={busy} onChange={event => void mutate("set_study_squad_goal_done", { p_goal_id: goal.id, p_done: event.target.checked }, "Goal progress saved.")} /><span>{goal.title}<small>{goal.done_count} completed · added by {goal.created_by}</small></span></label>) : <p className="squad-empty-note">Add a goal to get your squad started.</p>}
          <p className="community-kicker leaderboard-title">Weekly leaderboard</p>
          {[...squad.members].filter(member => member.week_minutes !== null).sort((a,b) => (b.week_minutes || 0) - (a.week_minutes || 0)).map((member,index) => <p className="leader-row" key={member.id}><b>0{index+1}   {member.name}</b><b>{member.week_minutes} min</b></p>)}
          {!squad.members.some(member => member.week_minutes !== null && member.week_minutes > 0) && <p className="squad-empty-note">Turn on progress sharing and finish a focus session to show weekly minutes.</p>}
          <div className="squad-focus-action">{activeFocus ? <><strong>Focus session · {duration}</strong><button className="community-secondary" disabled={busy} onClick={() => void mutate("finish_study_focus", { p_session_id: activeFocus.id }, "Focus minutes saved.")}>Finish session</button></> : <button className="community-secondary" disabled={busy} onClick={() => void mutate("start_study_focus", { p_squad_id: squad.id }, "Focus session started.")}>Start a focus session</button>}</div>
          <div className="squad-call-actions"><CallIconButton icon={FiPhoneCall} label="Start audio group call" disabled={busy} onClick={() => void startCall("audio")} /><CallIconButton icon={FiVideo} label="Start video group call" disabled={busy} onClick={() => void startCall("video")} />{calling && <span role="status">Opening call…</span>}</div>
        </> : <p className="squad-empty-note">Create a squad or join one to set goals and study together.</p>}
      </section>
    </div>}
  </main>;
}
