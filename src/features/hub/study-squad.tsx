"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar, CampusBrand, CommunityHeading, Toggle } from "@/features/community/ui";

const squad = [
  { name: "Chinenye Okafor", avatar: "Chinenye", minutes: 46, days: 4 },
  { name: "Tobi Adeyemi", avatar: "Tobi", minutes: 62, days: 7 },
  { name: "Amaka Eze", avatar: "Amaka", minutes: 38, days: 3 },
];

export function StudySquad() {
  const [sharing, setSharing] = useState(true);
  const [nudged, setNudged] = useState<string[]>([]);
  const [goals, setGoals] = useState([true, false, false]);
  return <main className="community-page hub-page hub-subpage">
    <CampusBrand /><CommunityHeading eyebrow="Night Library  /  Study squad" title="Study squad" description="Small goals. Stronger streaks." action={<Link className="community-secondary" href="/hub">← Night Library</Link>} />
    <div className="squad-layout">
      <section className="community-card squad-members">
        <p className="community-kicker">SEET streak club</p><h2>Your squad</h2>
        <Toggle label="Share focus & streaks" checked={sharing} onChange={setSharing} />
        <p className="squad-note">Opt-in: shares status, minutes and streaks only.</p>
        {squad.map((member, index) => <div className="squad-member" data-own={index === 0} key={member.name}>
          <Avatar name={member.avatar} size={69} /><span><strong>{member.name}</strong><small>{member.minutes} min today  ·  ♨ {member.days} days</small></span>
          {index > 0 && <button className="community-secondary" onClick={() => setNudged(old => [...old, member.name])}>{nudged.includes(member.name) ? "Nudged" : "Nudge"}</button>}
        </div>)}
      </section>
      <section className="community-card squad-goals">
        <p className="community-kicker">Today’s goals</p>
        {["Review MTH 201 past questions", "Finish one 25-minute focus block", "Upload notes to the squad"].map((goal, i) =>
          <button key={goal} onClick={() => setGoals(old => old.map((v, j) => i === j ? !v : v))}>{goals[i] ? "✓" : "□"}  {goal}</button>)}
        <p className="community-kicker leaderboard-title">Weekly leaderboard</p>
        {[squad[1], squad[0], squad[2]].map((m, i) => <p className="leader-row" key={m.name}><b>0{i+1}   {m.name}</b><b>{[214,186,152][i]} min</b></p>)}
      </section>
    </div>
  </main>;
}
