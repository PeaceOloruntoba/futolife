"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CampusBrand, CommunityHeading, Toggle } from "@/features/community/ui";
import { defaultClass, displayTime, type ScheduledClass } from "./hub-data";

const dateString = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;

export function ClassScheduler() {
  const router = useRouter();
  const [month, setMonth] = useState(new Date(2026, 8, 1));
  const [date, setDate] = useState(defaultClass.date);
  const [details, setDetails] = useState<ScheduledClass>(defaultClass);
  const [time, setTime] = useState(defaultClass.time);
  const [editingTime, setEditingTime] = useState(false);
  const days = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate();
  const leading = (month.getDay()+6)%7;
  function confirm() {
    const scheduled = { ...details, date, time };
    try { localStorage.setItem("futolife:night-class", JSON.stringify(scheduled)); } catch { /* Storage may be unavailable. */ }
    router.push("/hub");
  }
  return <main className="community-page hub-page hub-subpage">
    <CampusBrand /><CommunityHeading eyebrow="Night Library  /  Night classes" title="Schedule a night class" description="Find a time that works for your people." action={<Link className="community-secondary" href="/hub">← Night Library</Link>} />
    <div className="schedule-layout">
      <section className="community-card schedule-card">
        <p className="community-kicker">01  /  Pick a date</p>
        <div className="calendar-heading"><h2>{month.toLocaleDateString("en-NG", { month: "long", year: "numeric" })}</h2>
          <div><button aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}>‹</button><button aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}>›</button></div></div>
        <div className="calendar-grid">
          {["M","T","W","T","F","S","S"].map((day, i) => <span key={i}>{day}</span>)}
          {Array.from({ length: leading }, (_, i) => <i key={`empty-${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const value = dateString(new Date(month.getFullYear(), month.getMonth(), i+1));
            return <button key={value} aria-pressed={date === value} onClick={() => setDate(value)}>{i+1}</button>;
          })}
        </div>
        <button className="community-primary schedule-time" onClick={() => setEditingTime(!editingTime)}>◷  {displayTime(time)}  (WAT)</button>
        {editingTime && <input aria-label="Class time" type="time" value={time} onChange={e => setTime(e.target.value || defaultClass.time)} />}
      </section>
      <section className="community-card schedule-card class-details">
        <p className="community-kicker">02  /  Class details</p>
        <select aria-label="Class course" value={details.course} onChange={e => setDetails(old => ({ ...old, course: e.target.value }))}>
          {["CSC 301 / Linked lists", "MTH 201 / Past questions", "EEE 203 / Circuit theory"].map(course => <option key={course}>{course}</option>)}
        </select>
        <p className="community-kicker invite-label">Invite friends</p>
        <div className="invite-buttons">{["Amaka","Emeka","Tobi"].map(name => <button key={name} aria-pressed={details.friends.includes(name)} onClick={() => setDetails(old => ({ ...old, friends: old.friends.includes(name) ? old.friends.filter(n => n !== name) : [...old.friends, name] }))}>{details.friends.includes(name) ? "✓" : "+"} {name}</button>)}</div>
        <Toggle label="Remind me 15 minutes before" checked={details.reminder} onChange={v => setDetails(old => ({ ...old, reminder: v }))} />
        <Toggle label="Notify invited friends" checked={details.notify} onChange={v => setDetails(old => ({ ...old, notify: v }))} />
        <button className="community-primary schedule-confirm" onClick={confirm}>Confirm night class →</button>
      </section>
    </div>
  </main>;
}
