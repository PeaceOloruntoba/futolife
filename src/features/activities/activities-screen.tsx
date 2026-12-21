"use client";

import Link from "next/link";
import { useState } from "react";
import { CampusBrand, CommunityHeading } from "@/features/community/ui";

const standings = [
  { name: "Tobi Adeyemi", score: 214, reward: 100 },
  { name: "Chinenye Okafor", score: 186, reward: 70 },
  { name: "Amaka Eze", score: 152, reward: 50 },
  { name: "Emeka Nwosu", score: 121, reward: 30 },
  { name: "Adaeze", score: 98, reward: 10 },
];
const history = [
  { title: "Daily check-in", detail: "Explore · Sample activity", date: "18 Dec", points: "+20 FLN" },
  { title: "Study squad session", detail: "Night Library · Sample activity", date: "17 Dec", points: "Study" },
  { title: "Daily question", detail: "Explore · Sample activity", date: "17 Dec", points: "+25 FLN" },
];
const olderHistory = [{ title: "Campus check-in", detail: "Explore · Sample activity", date: "10 Dec", points: "+20 FLN" }];
export function ActivitiesScreen({ leaderboard = false }: { leaderboard?: boolean }) {
  const [period, setPeriod] = useState("This week");
  return <main className="community-page activities-page"><CampusBrand />
    <CommunityHeading eyebrow="Me / Campus activity" title={leaderboard ? "Leaderboard" : "Activities"}
      description={leaderboard ? "Weekly campus standings and FLN rewards." : "Review your campus activity and rewards."}
      action={<Link className="community-secondary" href={leaderboard ? "/activities" : "/leaderboard"}>{leaderboard ? "Activity history" : "Leaderboard"} →</Link>} />
    <nav className="activity-nav" aria-label="Activity views">
      <Link href="/activities" aria-current={!leaderboard ? "page" : undefined}>My activity</Link>
      <Link href="/activities/events">Campus events</Link>
      <Link href="/leaderboard" aria-current={leaderboard ? "page" : undefined}>Leaderboard</Link>
    </nav>
    <section className="community-card activity-panel">
      <p className="community-kicker">Sample data</p><h2>{leaderboard ? "Weekly standings" : "Activity history"}</h2>
      {leaderboard ? <div className="activity-list">{standings.map((s, i) => <div key={s.name}><strong>0{i+1} · {s.name}</strong><span>{s.score} points</span><b>{s.reward} FLN</b></div>)}</div> :
        <><select aria-label="Activity period" value={period} onChange={e => setPeriod(e.target.value)}><option>This week</option><option>All time</option></select>
          <div className="activity-list">{[...history, ...(period === "All time" ? olderHistory : [])].map(a => <div key={a.title}><strong>{a.title}<small>{a.detail}</small></strong><span>{a.date}</span><b>{a.points}</b></div>)}</div></>}
    </section>
  </main>;
}
