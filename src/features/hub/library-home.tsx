"use client";

import Link from "next/link";
import { useState } from "react";
import { CampusBrand } from "@/features/community/ui";
import { useLocalState } from "@/features/community/local-state";
import { defaultClass, displayTime, rooms, type ScheduledClass } from "./hub-data";

export function LibraryHome({ mode = "library" }: { mode?: "library" | "sessions" | "focus" }) {
  const [department, setDepartment] = useState("All departments");
  const [level, setLevel] = useState("All levels");
  const [scheduled] = useLocalState<ScheduledClass>("futolife:night-class", defaultClass);
  const visible = rooms.filter(room => (department === "All departments" || room.department === department) && (level === "All levels" || room.level === level));
  return <main className={`community-page hub-page library-home library-${mode}`}>
    <CampusBrand />
    <section className="library-hero">
      <p className="community-kicker">05  /  After hours</p>
      <h1>{mode === "library" ? "Night Library" : mode === "focus" ? "Focus sessions" : "Study sessions"}</h1>
      <p>Find your people. Put in the work.</p>
      <div className="hero-actions">
        <Link className="community-primary" href="/hub/focus/new">＋ Start a room</Link>
        <Link className="community-secondary" href="/hub/squads">Study squad  ↗</Link>
      </div>
    </section>
    <section className="library-rooms">
      <div className="library-section-heading"><p className="community-kicker">●  Live study rooms</p>
        {mode === "library" && <Link className="library-all-rooms" href="/hub/sessions">All rooms →</Link>}</div>
      <div className="library-filters">
        <select aria-label="Filter department" value={department} onChange={e => setDepartment(e.target.value)}>
          {["All departments", "Engineering", "Computer Science"].map(v => <option key={v} value={v}>{v === "All departments" ? "Department" : v}</option>)}
        </select>
        <select aria-label="Filter level" value={level} onChange={e => setLevel(e.target.value)}>
          {["All levels", "200", "300"].map(v => <option key={v} value={v}>{v === "All levels" ? "Level" : v + " level"}</option>)}
        </select>
      </div>
      <div className="room-cards">{visible.map(room => <article className="community-card room-card" key={room.code}>
        <p className="community-kicker">{room.code}  /  Studying now</p>
        <h2><span className="desktop-label">{room.code}</span><span className="mobile-label">{room.title}</span></h2><strong>{room.title}</strong>
        <p className="room-meta">{room.count}/{room.capacity} students  ·  {room.minutes} min left</p>
        <Link className="community-primary" href={`/hub/focus/${room.code.toLowerCase().replace(" ", "-")}`}>Join room →</Link>
      </article>)}</div>
      {!visible.length && <p>No study rooms match these filters.</p>}
    </section>
    <section className="community-card night-class">
      <div><p className="community-kicker">Tonight’s night classes</p><h2>{displayTime(scheduled.time)}  /  {scheduled.course}</h2><p>✓ Class scheduled  ·  {scheduled.friends.length} friends invited</p></div>
      <Link className="community-primary" href="/hub/schedule">＋ Schedule a night class</Link>
    </section>
  </main>;
}
