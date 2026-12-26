"use client";

import Link from "next/link";
import { useState } from "react";
import { CampusBrand, CommunityHeading } from "@/features/community/ui";
import { eventDate, useCampusEvents, useEventInterests } from "./event-data";

export function CampusEvents({ eventId }: { eventId?: string }) {
  const [events] = useCampusEvents();
  const [interests, setInterests] = useEventInterests();
  const [savedOnly, setSavedOnly] = useState(false);
  const item = events.find(e => e.id === eventId && e.status === "published");
  return <main className="community-page activities-page"><CampusBrand />
    <CommunityHeading eyebrow="Campus activities" title={item?.title ?? "Campus events"}
      description="Discover study meetups and campus gatherings."
      action={<Link className="community-secondary" href="/activities">Activity history →</Link>} />
    <nav className="activity-nav" aria-label="Activity views"><Link href="/activities">My activity</Link>
      <Link href="/activities/events" aria-current="page">Campus events</Link><Link href="/leaderboard">Leaderboard</Link></nav>
    {eventId ? item ? <article className="community-card editorial-detail">
      <p className="community-kicker">{item.category}</p><h2>Event details</h2>
      <div className="listing-meta"><span>{eventDate(item.starts_at)} WAT</span><span>{item.location}</span></div>
      <p>{item.description}</p>
      <button className="community-primary" onClick={() => setInterests(old => old.includes(item.id) ? old.filter(id => id !== item.id) : [...old, item.id])}>
        {interests.includes(item.id) ? "Remove from saved events" : "Save event"}
      </button>
      <Link className="editorial-back" href="/activities/events"> ← All events</Link>
    </article> : <p className="community-card">Event unavailable.</p> :
      <><div className="activity-nav"><button className="community-secondary" aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>All events</button>
        <button className="community-secondary" aria-pressed={savedOnly} onClick={() => setSavedOnly(true)}>Saved</button></div>
      {savedOnly && !interests.length && <p className="settings-hint">You haven’t saved any events yet.</p>}
      <div className="editorial-cards">{events.filter(e => e.status === "published" && (!savedOnly || interests.includes(e.id))).map(e => <article key={e.id} className="community-card listing-card">
        <p className="community-kicker">{e.category}</p><h2>{e.title}</h2><p>{e.description}</p>
        <div className="listing-meta"><span>{eventDate(e.starts_at)} WAT</span><span>{e.location}</span></div>
        <Link className="community-primary" href={`/activities/events/${e.id}`}>View event →</Link>
      </article>)}</div></>}
    <p className="settings-hint">Event previews are stored on this device.</p>
  </main>;
}
