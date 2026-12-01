"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiAward, FiClock, FiRefreshCw, FiTrendingUp } from "react-icons/fi";
import { createClient } from "@/lib/supabase/browser";

type Member = { rank: number; profile_id: string; display_name: string; avatar_url: string | null; score: number; reward: number | null; cycle_start?: string };
type BoardData = { week_start: string; payout_at: string; resets_at: string; leaderboard: Member[]; featured_winners: Member[] };
const prizes = [100, 70, 50, 30, 10];

function formatDate(value: string) {
  const timestamp = value.match(/(?:Z|[+-]\d\d:\d\d)$/) ? value : value.replace(" ", "T") + (value.length === 10 ? "T00:00:00+01:00" : "+01:00");
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(timestamp));
}

function MemberRow({ member, featured = false }: { member: Member; featured?: boolean }) {
  return <li className={`leaderboard-row${member.rank <= 3 ? " leaderboard-podium" : ""}`}>
    <span className="leaderboard-rank">{member.rank <= 3 ? ["🥇", "🥈", "🥉"][member.rank - 1] : `#${member.rank}`}</span>
    {member.avatar_url ? <img className="leaderboard-avatar" src={member.avatar_url} alt=""/> : <span className="leaderboard-avatar leaderboard-avatar-fallback">{member.display_name.slice(0, 1).toUpperCase()}</span>}
    <span className="leaderboard-member-copy"><b>{member.display_name}</b>{featured && <small>Featured weekly contributor</small>}</span>
    <span className="leaderboard-points"><b>{member.score.toLocaleString()}</b><small>pts</small></span>
    <span className="leaderboard-prize">{member.reward ? `${member.reward} FLN` : "—"}</span>
  </li>;
}

export function Leaderboard() {
  const supabase = useMemo(() => createClient(), []);
  const [board, setBoard] = useState<BoardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!supabase) { setError("Leaderboard data is unavailable right now."); setLoading(false); return; }
    setLoading(true); setError("");
    const { data, error: requestError } = await supabase.rpc("get_weekly_leaderboard");
    if (requestError) setError("We couldn’t load the leaderboard. Please try again.");
    else setBoard(data as BoardData);
    setLoading(false);
  }, [supabase]);
  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);

  const activeBoard = board?.leaderboard ?? [];
  const winners = board?.featured_winners ?? [];
  return <main className="leaderboard-page">
    <section className="leaderboard-overview">
      <div className="leaderboard-hero-copy"><span className="landing-kicker"><FiTrendingUp/> THE FUTO LIFE WEEKLY LEADERBOARD</span>
        <h1>Show up.<br/><em>Make an impact.</em></h1>
        <p>Every helpful post, thoughtful comment and positive campus connection moves the community forward. The most active contributors earn weekly FLN rewards and a place in the spotlight.</p>
        <Link className="landing-primary" href="/community">Join the community <span>↗</span></Link>
      </div>
      <aside className="leaderboard-cycle-card"><div className="leaderboard-cycle-icon"><FiClock/></div><span className="eyebrow">THIS WEEK’S PRIZES</span><h2>Earn up to 100 FLN</h2>
        <p>Rankings restart every Sunday at 00:00 WAT. The top five are credited and featured every Saturday at 23:50 WAT.</p>
        <div className="leaderboard-prize-list">{prizes.map((prize, index) => <span key={prize}><b>#{index + 1}</b><strong>{prize} FLN</strong></span>)}</div>
        {board && <small className="leaderboard-cycle-meta">Next payout · {formatDate(board.payout_at)}<br/>Next reset · {formatDate(board.resets_at)}</small>}
      </aside>
    </section>
    <section className="leaderboard-content-grid">
      <section className="leaderboard-panel"><header className="leaderboard-panel-head"><div><span className="eyebrow">CURRENT STANDINGS</span><h2>Community leaderboard</h2>{board && <p>Week of {formatDate(board.week_start)}</p>}</div><button className="leaderboard-refresh" onClick={() => void refresh()} aria-label="Refresh leaderboard" disabled={loading}><FiRefreshCw/></button></header>
        {loading ? <p className="leaderboard-empty" role="status">Loading this week’s standings…</p> : error ? <div className="leaderboard-empty"><p>{error}</p><button className="secondary" onClick={() => void refresh()}>Try again</button></div> : activeBoard.length ? <ol className="leaderboard-list">{activeBoard.map(member => <MemberRow key={member.profile_id} member={member}/>)}</ol> : <div className="leaderboard-empty"><FiAward/><b>Be the first to climb this week</b><p>Share something useful or join a campus conversation to get started.</p></div>}
        <p className="leaderboard-scoring-note">Scores reward original posts, helpful comments, positive reactions, accepted friend connections and successful referrals. Daily limits keep the rankings fair.</p>
      </section>
      <aside className="leaderboard-featured-panel"><header className="leaderboard-panel-head"><div><span className="eyebrow">HALL OF FAME</span><h2>Featured contributors</h2><p>Last week’s top five</p></div><FiAward className="leaderboard-award-icon"/></header>
        {winners.length ? <ol className="leaderboard-list">{winners.map(member => <MemberRow key={member.profile_id} member={member} featured/>)}</ol> : <div className="leaderboard-empty"><FiAward/><b>Your name could be here</b><p>Weekly winners appear here after the first Saturday payout.</p></div>}
      </aside>
    </section>
  </main>;
}
