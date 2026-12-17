"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiArrowRight, FiBell, FiCheck, FiHome, FiHelpCircle, FiMessageCircle, FiUser, FiUserPlus, FiUsers } from "react-icons/fi";
import { createClient } from "@/lib/supabase/browser";
import { useAuthSession } from "@/components/auth-session-provider";
import { NotificationCenter } from "@/components/notification-center";

type Activity = { id: string; notification_type: "friend_request" | "friend_accepted" | "message"; title: string; summary: string; target_path: string; created_at: string; read_at: string | null };

export function CommunityNotifications() {
  const supabase = useMemo(() => createClient(), []);
  const { status, userId } = useAuthSession();
  const router = useRouter();
  const [items, setItems] = useState<Activity[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!supabase || !userId) { setLoading(false); return; }
    const { data } = await supabase.from("notifications").select("id,notification_type,title,summary,target_path,created_at,read_at").order("created_at", { ascending: false }).limit(40);
    const rows = (data ?? []) as Activity[];
    setItems(rows);
    setUnread(rows.filter(row => !row.read_at).length);
    setLoading(false);
  }, [supabase, userId]);
  useEffect(() => { if (status === "signed-in") void load(); else setLoading(false); }, [load, status]);
  useEffect(() => {
    if (!supabase || !userId) return;
    const channel = supabase.channel(`community-notifications-page-${userId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${userId}` }, () => void load()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, supabase, userId]);
  async function markRead(row: Activity) {
    if (!supabase) return;
    if (!row.read_at) {
      const readAt = new Date().toISOString();
      setItems(current => current.map(item => item.id === row.id ? { ...item, read_at: readAt } : item));
      setUnread(value => Math.max(0, value - 1));
      await supabase.from("notifications").update({ read_at: readAt }).eq("id", row.id);
    }
    const target = row.target_path.startsWith("/community/") && !row.target_path.startsWith("//") ? row.target_path : "/community";
    router.push(target);
  }
  async function markAllRead() {
    if (!supabase || !userId || !unread) return;
    const readAt = new Date().toISOString();
    setItems(current => current.map(item => item.read_at ? item : { ...item, read_at: readAt }));
    setUnread(0);
    await supabase.from("notifications").update({ read_at: readAt }).eq("recipient_id", userId).is("read_at", null);
  }
  return <main className="community-notifications-page">
    <header className="community-notifications-header"><Link className="community-back-link" href="/explore" aria-label="Back to campus"><FiArrowLeft/><span>Back to campus</span></Link><div><span className="community-side-label">FUTO LIFE&nbsp; / &nbsp;COMMUNITY</span><h1>Notifications</h1></div><NotificationCenter/></header>
    <div className="community-notifications-layout"><aside className="community-side-nav"><span className="community-side-label">Campus social</span><Link href="/community/feed"><FiHome/>Feed</Link><Link href="/community/friends"><FiUsers/>Friends</Link><Link href="/community/messages"><FiMessageCircle/>Chats</Link><Link href="/community/profile"><FiUser/>Profile</Link><Link href="/explore?tour=1"><FiHelpCircle/>Help &amp; tour</Link></aside>
      <section className="community-notification-list"><header><div><span className="community-side-label">Your activity</span><h2>Updates, without the noise</h2></div>{unread>0&&<button className="campus-map-secondary" onClick={()=>void markAllRead()}><FiCheck/> Mark all read</button>}</header>
        {loading?<p className="community-notification-empty">Loading notifications…</p>:status!=="signed-in"?<div className="community-notification-empty"><span className="chat-empty-icon"><FiBell/></span><h2>Sign in to see your alerts</h2><p>Friend requests and messages will show here when you’re signed in.</p><Link className="primary" href="/explore?auth=signin&next=%2Fcommunity%2Fnotifications">Sign in <FiArrowRight/></Link></div>:items.length?items.map(item=><button key={item.id} className={`community-notification-row${item.read_at?"":" unread"}`} onClick={()=>void markRead(item)}><span className="community-notification-icon">{item.notification_type==="message"?<FiMessageCircle/>:<FiUserPlus/>}</span><span><b>{item.title}</b><small>{item.summary}</small><time>{new Date(item.created_at).toLocaleString()}</time></span>{!item.read_at&&<i/>}</button>):<div className="community-notification-empty"><span className="chat-empty-icon"><FiBell/></span><h2>You’re all caught up</h2><p>Friend requests and other campus activity will appear here when they arrive.</p><Link className="primary" href="/community/feed">Back to feed <FiArrowRight/></Link><small>No new notifications. You can keep exploring campus.</small></div>}
      </section>
      <aside className="community-notification-context"><span className="community-side-label">Stay in control</span><h2>Your alerts, your choice.</h2><p>Manage alerts and privacy from your profile. You decide which updates you receive.</p><Link className="primary" href="/community/profile">Manage preferences <FiArrowRight/></Link></aside>
    </div>
    <nav className="community-bottom-nav" aria-label="Community navigation"><Link href="/community/feed"><FiHome/><span>Feed</span></Link><Link href="/community/friends"><FiUsers/><span>Friends</span></Link><Link href="/community/messages"><FiMessageCircle/><span>Chats</span></Link><Link href="/community/profile"><FiUser/><span>Profile</span></Link></nav>
  </main>;
}
