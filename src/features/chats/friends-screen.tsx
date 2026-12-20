"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { members } from "./chat-data";
import { ChatTabs } from "./chat-screen";

export function FriendsScreen({ mode = "list", profile }: { mode?: "list" | "requests" | "profile"; profile?: string }) {
  const [requests, setRequests] = useState<Record<string, string>>({});
  const member = members.find(m => m.avatar.toLowerCase() === profile);
  return <main className="community-page friends-page">
    <CampusBrand /><CommunityHeading eyebrow="04  /  Campus community" title={mode === "requests" ? "Friend requests" : mode === "profile" ? "Friend profile" : "Friends"} action={<ChatTabs />} />
    <section className="community-card friends-card">
      {mode === "profile" ? member ? <>
        <Avatar name={member.avatar} size={90} /><h2>{member.name}</h2><p>{member.status}</p>
        <button className="community-primary" onClick={() => setRequests(old => ({ ...old, [member.name]: "Requested" }))}>{requests[member.name] ?? "Add friend"}</button>
      </> : <p>Profile unavailable.</p> : members.map(m => <div className="member-row" key={m.name}>
        <Avatar name={m.avatar} size={49} /><span><strong>{m.name}</strong><small>{m.status}</small></span>
        {mode === "requests" ? <button className="community-primary" onClick={() => setRequests(old => ({ ...old, [m.name]: "Accepted" }))}>{requests[m.name] ?? "Accept"}</button> :
          <Link className="community-secondary" href={`/chats/friends/${m.avatar.toLowerCase()}`}>View</Link>}
      </div>)}
      <Link className="community-secondary" href={mode === "requests" ? "/chats/friends" : "/chats/friends/requests"}>{mode === "requests" ? "Back to friends" : "Friend requests →"}</Link>
    </section>
  </main>;
}
