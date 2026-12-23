"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";

type Member = { id: string; name: string; avatar_url: string | null; sharing_enabled: boolean; is_owner: boolean; today_minutes: number | null; week_minutes: number | null };
type Goal = { id: string; title: string; due_on: string | null; created_by: string; done_by_me: boolean; done_count: number };
type Focus = { id: string; started_at: string } | null;
type Squad = { id: string; name: string; description: string; invite_code: string; is_owner: boolean; sharing_enabled: boolean; members: Member[]; goals: Goal[]; active_focus: Focus };
type State = { squads: Squad[] };
const readState = (value: unknown): State => {
  if (!value || typeof value !== "object") return { squads: [] };
  const raw = value as { squads?: unknown };
  return { squads: Array.isArray(raw.squads) ? raw.squads as Squad[] : [] };
};

export function StudySquad() {
  const client = useMemo(() => createClient(), []);
  const [state, setState] = useState<State>({ squads: [] });
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [squadName, setSquadName] = useState("");
  const [squadDescription, setSquadDescription] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [clock, setClock] = useState(Date.now());

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const { data, error: loadError } = await client.rpc("get_study_together_state");
    if (loadError) setError(loadError.message);
    else {
      const next = readState(data);
      setState(next);
      setSelectedId(current => next.squads.some(squad => squad.id === current) ? current : next.squads[0]?.id || "");
    }
    setLoading(false);
  }, [client]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!state.squads.some(squad => squad.active_focus)) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [state.squads]);

  const squad = state.squads.find(item => item.id === selectedId) || null;
  const activeFocus = squad?.active_focus || null;
  const activeElapsed = activeFocus ? Math.max(0, Math.floor((clock - new Date(activeFocus.started_at).getTime()) / 1000)) : 0;
  const run = async (action: () => PromiseLike<{ error: { message: string } | null }>, success: string) => {
    setPending(true); setError(""); setNotice("");
    try {
      const result = await action();
      if (result.error) throw new Error(result.error.message);
      setNotice(success);
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Study Together could not save that change."); }
    finally { setPending(false); }
  };
  const createSquad = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true); setError(""); setNotice("");
    const { data, error: createError } = await client.rpc("create_study_squad", { p_name: squadName, p_description: squadDescription });
    if (createError) setError(createError.message);
    else { setSquadName(""); setSquadDescription(""); setSelectedId(String(data)); setNotice("Your study squad is ready."); await load(); }
    setPending(false);
  };
  const joinSquad = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true); setError(""); setNotice("");
    const { data, error: joinError } = await client.rpc("join_study_squad", { p_invite_code: inviteCode.trim().toUpperCase() });
    if (joinError) setError(joinError.message);
    else { setInviteCode(""); setSelectedId(String(data)); setNotice("You joined the study squad."); await load(); }
    setPending(false);
  };
  const addGoal = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!squad) return;
    setPending(true); setError(""); setNotice("");
    const { error: goalError } = await client.rpc("create_study_squad_goal", { p_squad_id: squad.id, p_title: goalTitle, p_due_on: null });
    if (goalError) setError(goalError.message);
    else { setGoalTitle(""); setNotice("Shared goal added."); await load(); }
    setPending(false);
  };
  const finishFocus = () => {
    if (!activeFocus) return;
    void run(() => client.rpc("finish_study_focus", { p_session_id: activeFocus.id }), "Focus session saved.");
  };
  const formatDuration = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return <main className="community-page hub-page hub-subpage study-together-page">
    <CampusBrand />
    <CommunityHeading eyebrow="Night Library / Study together" title="Study squad" description="Make a plan, focus together and keep progress visible on your terms." action={<Link className="community-secondary" href="/hub">← Night Library</Link>} />
    {(error || notice) && <p className={error ? "squad-feedback squad-error" : "squad-feedback squad-success"} role={error ? "alert" : "status"}>{error || notice}</p>}
    {loading && !state.squads.length ? <p role="status">Loading your squads…</p> : <>
      <section className="community-card squad-setup">
        <div><p className="community-kicker">Your study circles</p><h2>{state.squads.length ? "Choose a squad" : "Start studying together"}</h2></div>
        {state.squads.length > 0 && <label className="squad-picker">Current squad<select value={squad?.id || ""} onChange={event => setSelectedId(event.target.value)}>{state.squads.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>}
        <details><summary>Create a squad</summary><form className="squad-form" onSubmit={createSquad}><label>Squad name<input value={squadName} onChange={event => setSquadName(event.target.value)} minLength={2} maxLength={60} required /></label><label>Description (optional)<input value={squadDescription} onChange={event => setSquadDescription(event.target.value)} maxLength={240} /></label><button className="community-primary" disabled={pending}>Create squad</button></form></details>
        <details><summary>Join with an invite code</summary><form className="squad-form squad-join-form" onSubmit={joinSquad}><label>Invite code<input value={inviteCode} onChange={event => setInviteCode(event.target.value.toUpperCase())} minLength={8} maxLength={8} autoCapitalize="characters" required /></label><button className="community-primary" disabled={pending}>Join squad</button></form></details>
      </section>
      {!squad ? <section className="community-card squad-empty"><h2>No squads yet</h2><p>Create a squad or join one with a friend’s invite code. Each squad can have up to 20 members.</p></section> : <div className="squad-layout">
        <section className="community-card squad-members">
          <p className="community-kicker">Your circle</p><h2>{squad.name}</h2>{squad.description && <p className="squad-description">{squad.description}</p>}
          <div className="squad-invite"><span>Invite code <strong>{squad.invite_code}</strong></span><button className="community-secondary" onClick={async () => { try { await navigator.clipboard.writeText(squad.invite_code); setNotice("Invite code copied."); } catch { setNotice(`Invite code: ${squad.invite_code}`); } }}>Copy</button></div>
          <div className="squad-sharing"><div><strong>Share my study progress</strong><small>When off, other members can’t see your focus minutes or leaderboard score.</small></div><button role="switch" aria-checked={squad.sharing_enabled} disabled={pending} onClick={() => void run(() => client.rpc("set_study_squad_sharing", { p_squad_id: squad.id, p_enabled: !squad.sharing_enabled }), squad.sharing_enabled ? "Progress sharing turned off." : "Progress sharing turned on.")}>{squad.sharing_enabled ? "On" : "Off"}</button></div>
          <p className="community-kicker squad-members-kicker">Members · {squad.members.length}/20</p>
          {squad.members.map(member => <div className="squad-member" key={member.id}><Avatar name={member.name} avatarUrl={member.avatar_url} size={52} /><span><strong>{member.name}{member.is_owner ? " · Owner" : ""}</strong><small>{member.today_minutes === null ? "Progress private" : `${member.today_minutes} min today`}{member.sharing_enabled && member.week_minutes !== null ? ` · ${member.week_minutes} min this week` : ""}</small></span></div>)}
          {squad.is_owner ? <button className="community-secondary squad-leave" disabled={pending} onClick={() => { if (window.confirm(`Disband ${squad.name}? This removes the squad, its goals and focus history for every member.`)) void run(() => client.rpc("disband_study_squad", { p_squad_id: squad.id }), "Study squad disbanded."); }}>Disband squad</button> : <button className="community-secondary squad-leave" disabled={pending} onClick={() => void run(() => client.rpc("leave_study_squad", { p_squad_id: squad.id }), "You left the study squad.")}>Leave squad</button>}
        </section>
        <section className="community-card squad-goals">
          <p className="community-kicker">Shared goals</p><h2>What are we working on?</h2>
          <form className="squad-goal-form" onSubmit={addGoal}><input aria-label="New shared goal" placeholder="e.g. Finish MTH 201 past questions" value={goalTitle} onChange={event => setGoalTitle(event.target.value)} minLength={2} maxLength={160} required /><button className="community-primary" disabled={pending}>Add goal</button></form>
          {!squad.goals.length ? <p className="squad-empty-note">Add a goal for everyone in the squad.</p> : <div className="squad-goal-list">{squad.goals.map(goal => <label className="squad-goal" key={goal.id}><input type="checkbox" checked={goal.done_by_me} disabled={pending} onChange={event => void run(() => client.rpc("set_study_squad_goal_done", { p_goal_id: goal.id, p_done: event.target.checked }), "Goal progress saved.")} /><span><strong>{goal.title}</strong><small>{goal.done_count} member{goal.done_count === 1 ? "" : "s"} completed{goal.created_by ? ` · added by ${goal.created_by}` : ""}</small></span></label>)}</div>}
          <div className="squad-focus"><p className="community-kicker">Focus together</p><h3>{activeFocus ? "Your focus session is running" : "Start a shared focus session"}</h3>{activeFocus ? <><strong className="squad-focus-clock">{formatDuration(activeElapsed)}</strong><p>This timer is saved to the server and will keep running if you close this page.</p><button className="community-primary" disabled={pending} onClick={finishFocus}>Finish and save minutes</button></> : <><p>Focus minutes are counted from server time, up to three hours per session.</p><button className="community-primary" disabled={pending} onClick={() => void run(() => client.rpc("start_study_focus", { p_squad_id: squad.id }), "Focus session started.")}>Start focus session</button></>}</div>
          <p className="community-kicker leaderboard-title">This week · shared minutes</p>
          {[...squad.members].filter(member => member.week_minutes !== null).sort((a,b) => (b.week_minutes || 0) - (a.week_minutes || 0)).map((member,index) => <p className="leader-row" key={member.id}><b>0{index + 1} · {member.name}</b><b>{member.week_minutes} min</b></p>)}
          {!squad.members.some(member => member.week_minutes !== null && member.week_minutes > 0) && <p className="squad-empty-note">Turn on progress sharing and complete a focus session to appear here.</p>}
        </section>
      </div>}
    </>}
  </main>;
}
