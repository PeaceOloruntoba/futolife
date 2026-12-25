"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CampusBrand } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";
import { DEPARTMENTS, LEVELS, type StudyRoom, type SquadDirectoryEntry } from "./room-types";

export function LibraryHome({ mode = "library" }: { mode?: "library" | "sessions" | "focus" }) {
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [rooms, setRooms] = useState<StudyRoom[]>([]);
  const [squads, setSquads] = useState<SquadDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const client = createClient();
      const [roomResult, squadResult] = await Promise.all([
        client.rpc("list_study_rooms"), client.rpc("list_study_squad_directory"),
      ]);
      if (roomResult.error || squadResult.error) throw roomResult.error || squadResult.error;
      setRooms((roomResult.data || []) as StudyRoom[]);
      setSquads((squadResult.data || []) as SquadDirectoryEntry[]);
    } catch (cause) {
      setError(cause && typeof cause === "object" && "message" in cause ? String(cause.message) : "Could not load the library.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  async function requestSquad(id: string) {
    setPendingId(id); setError("");
    try {
      const { data, error: requestError } = await createClient().rpc("request_study_squad_join", { p_squad_id: id });
      if (requestError) throw requestError;
      if (data) void dispatchNotificationPush("squad_join_request", String(data));
      setSquads(old => old.map(squad => squad.id === id ? { ...squad, pending: true } : squad));
    } catch (cause) { setError(cause && typeof cause === "object" && "message" in cause ? String(cause.message) : "Could not request to join."); }
    finally { setPendingId(""); }
  }
  const departments = [...new Set([...DEPARTMENTS, ...rooms.map(room => room.department)])].sort();
  const visible = rooms.filter(room => (!department || room.department === department) && (!level || room.level === Number(level)));
  return <main className={`community-page hub-page library-home library-${mode}`}>
    <CampusBrand />
    <section className="library-hero">
      <p className="community-kicker">05 / After hours</p>
      <h1>{mode === "library" ? "Night Library" : mode === "focus" ? "Focus sessions" : "Study sessions"}</h1>
      <p>Find your people. Put in the work.</p>
      <div className="hero-actions">
        <Link className="community-primary" href="/hub/rooms/new">＋ Start a room</Link>
        <Link className="community-secondary" href="/hub/squads">Study squad ↗</Link>
      </div>
    </section>
    {error && <div role="alert" className="squad-feedback squad-error">{error} <button onClick={() => void load()}>Retry</button></div>}
    <section className="library-rooms">
      <div className="library-section-heading"><p className="community-kicker">● Live study rooms</p>
        {mode === "library" && <Link className="library-all-rooms" href="/hub/sessions">All rooms →</Link>}</div>
      <div className="library-filters">
        <select aria-label="Filter department" value={department} onChange={e => setDepartment(e.target.value)}>
          <option value="">Department</option>{departments.map(v => <option key={v}>{v}</option>)}
        </select>
        <select aria-label="Filter level" value={level} onChange={e => setLevel(e.target.value)}>
          <option value="">Level</option>{LEVELS.map(v => <option key={v} value={v}>{v} level</option>)}
        </select>
      </div>
      {loading ? <LoadingState label="Loading study rooms" /> : <>
        <div className="room-cards">{visible.map(room => <article className="community-card room-card" key={room.id}>
          <p className="community-kicker">{room.course_code || room.department} / {room.level} level</p>
          <h2><span className="desktop-label">{room.course_code || room.title}</span><span className="mobile-label">{room.title}</span></h2>
          <strong>{room.title}</strong>
          <p className="room-meta">{room.member_count}/{room.max_students} students · {room.department}</p>
          <Link className="community-primary" href={`/hub/rooms/${room.id}`}>{room.joined ? "Open room →" : room.member_count >= room.max_students ? "View full room →" : "Join room →"}</Link>
        </article>)}</div>
        {!visible.length && !error && <p>{rooms.length ? "No study rooms match these filters." : "No study rooms yet. Start one to invite other students."}</p>}
      </>}
    </section>
    <section className="library-rooms">
      <div className="library-section-heading"><p className="community-kicker">● Study squads</p>
        <Link className="library-all-rooms" href="/hub/squads">Manage squads →</Link></div>
      {loading ? null : <>
        <div className="room-cards">{squads.map(squad => <article className="community-card room-card" key={squad.id}>
          <p className="community-kicker">Study squad</p><h2>{squad.name}</h2>
          {squad.description && <strong>{squad.description}</strong>}
          <p className="room-meta">{squad.member_count} members</p>
          {squad.joined ? <Link className="community-primary" href="/hub/squads">Open squads →</Link> :
            <button className="community-primary" disabled={squad.pending || Boolean(pendingId)} onClick={() => void requestSquad(squad.id)}>
              {pendingId === squad.id ? "Requesting…" : squad.pending ? "Approval pending" : "Request to join →"}
            </button>}
        </article>)}</div>
        {!squads.length && !error && <p>No study squads yet. <Link href="/hub/squads">Create a squad</Link>.</p>}
      </>}
    </section>
  </main>;
}
