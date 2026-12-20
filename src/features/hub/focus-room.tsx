"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { ChatThread } from "@/features/chats/chat-thread";

export function FocusRoom({ session }: { session: string }) {
  const code = session === "new" ? "New" : session.replaceAll("-", " ").toUpperCase();
  const [remaining, setRemaining] = useState(25 * 60);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [share, setShare] = useState(false);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (!next) setDeadline(null);
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);
  function toggleTimer() {
    if (deadline) setDeadline(null);
    else {
      const seconds = remaining || 25 * 60;
      setRemaining(seconds);
      setDeadline(Date.now() + seconds * 1000);
    }
  }
  const time = `${String(Math.floor(remaining/60)).padStart(2,"0")}:${String(remaining%60).padStart(2,"0")}`;
  return <main className="community-page hub-page hub-subpage focus-page">
    <CampusBrand /><CommunityHeading eyebrow="Night Library  /  Live room" title={`${code}  /  Focus room`} action={<Link className="community-secondary" href="/hub">Leave</Link>} />
    <div className="focus-layout">
      <div className="focus-main">
        <div className="focus-art">
          <div className="focus-timer"><p className="community-kicker">{deadline ? "●  Focus session running" : "Pomodoro  /  Ready to focus"}</p>
            <div><strong>{time}</strong><button className="community-primary" onClick={toggleTimer}>{deadline ? "Ⅱ Pause" : "▶ Start"}</button></div>
          </div>
        </div>
        <section className="community-card room-controls">
          <p className="community-kicker">Room controls</p>
          <div>{[
            [mic ? "◉ Mute mic" : "Unmute mic", "Mic", () => setMic(!mic), mic],
            [camera ? "▣ Turn camera off" : "Turn camera on", "Camera", () => setCamera(!camera), false],
            [share ? "Stop sharing" : "↗ Share screen", "Share", () => setShare(!share), false],
            ["▤ Chat drawer", "Chat", () => setDrawer(!drawer), false],
          ].map(([label, short, action, active]) => <button key={String(short)} className={active ? "community-primary" : "community-secondary"} onClick={action as () => void}><span className="desktop-label">{String(label)}</span><span className="mobile-label">{String(short)}</span></button>)}</div>
          <p className="mobile-label">Notes: {code} revision sheet.pdf</p>
          {(share || !mic || !camera) && <p className="settings-hint">Device controls are previews. Live calling is not connected.</p>}
        </section>
      </div>
      <aside className="community-card focus-members">
        <p className="community-kicker">Room members  /  6 of 10</p>
        <div className="focus-member-grid">{[["Chinenye","Cam on"],["Tobi","Cam off"],["Amaka","Cam on"],["Emeka","Cam off"]].map(([name, status]) =>
          <div key={name}><Avatar name={name} size={70} /><span><strong>{name}</strong><small>{name === "Chinenye" && !camera ? "Cam off" : status}</small></span></div>)}</div>
        <div className="focus-resources"><p className="community-kicker">Notes & resources</p><p>Today’s focus: past questions, 2022–24.</p>
          <div className="resource-note">▣ {code} revision sheet.pdf</div>
          <button className="community-primary" onClick={() => setDrawer(!drawer)}>{drawer ? "Close chat drawer" : "▤ Open chat drawer"}</button></div>
      </aside>
    </div>
    {drawer && <section className="community-card focus-drawer"><h2>Room chat</h2><ChatThread conversation={`focus-${session}`} /></section>}
  </main>;
}
