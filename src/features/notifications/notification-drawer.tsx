"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FiBell, FiX, FiMessageCircle, FiPhoneCall, FiUserPlus, FiUsers, FiDownload, FiSettings } from "react-icons/fi";
import { useCommunityUser } from "@/features/chats/use-community-user";
import { ProfileAvatar } from "@/features/chats/profile-avatar";
import { createClient } from "@/lib/supabase/client";

type Item = { id: string; actor_name: string; notification_type: string; title: string; summary: string; target_path: string; created_at: string; read_at: string | null };
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function NotificationDrawer() {
  const { user } = useCommunityUser();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [installHelp, setInstallHelp] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const capture = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); };
    const installed = () => { setInstall(null); setInstallHelp(false); };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    return () => { window.removeEventListener("beforeinstallprompt", capture); window.removeEventListener("appinstalled", installed); };
  }, []);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const client = createClient();
    const load = async () => {
      const { data, error: loadError } = await client.from("notifications")
        .select("id,actor_name,notification_type,title,summary,target_path,created_at,read_at")
        .eq("recipient_id", user.id).order("created_at", { ascending: false }).limit(100);
      if (!alive) return;
      if (loadError) setError(loadError.message);
      else { setItems((data || []) as Item[]); setError(""); }
      setLoading(false);
    };
    setLoading(true); void load();
    const channel = client.channel(`notification-drawer:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `recipient_id=eq.${user.id}` }, () => void load()).subscribe();
    const timer = window.setInterval(() => void load(), 15000);
    return () => { alive = false; window.clearInterval(timer); void client.removeChannel(channel); };
  }, [user]);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);
  async function markRead(ids: string[]) {
    if (!user || !ids.length) return;
    const readAt = new Date().toISOString();
    const { error: updateError } = await createClient().from("notifications").update({ read_at: readAt }).eq("recipient_id", user.id).in("id", ids);
    if (updateError) { setError(updateError.message); return; }
    setItems(old => old.map(item => ids.includes(item.id) ? { ...item, read_at: readAt } : item));
  }
  async function installApp() {
    if (!install) { setInstallHelp(true); return; }
    await install.prompt();
    await install.userChoice;
    setInstall(null);
  }
  if (!user) return null;
  const unread = items.filter(item => !item.read_at);
  return <>
    <button type="button" className="notification-trigger" aria-label={`Notifications, ${unread.length} unread`} aria-expanded={open} onClick={() => setOpen(true)}>
      <FiBell />{unread.length > 0 && <span>{unread.length > 99 ? "99+" : unread.length}</span>}
    </button>
    {open && <div className="notification-drawer-overlay" onClick={() => setOpen(false)}>
      <aside className="notification-drawer" role="dialog" aria-modal="true" aria-label="Notifications" onClick={e => e.stopPropagation()}>
        <header><h2>Notifications</h2><button aria-label="Close notifications" onClick={() => setOpen(false)}><FiX /></button></header>
        <div className="notification-drawer-actions">
          <button disabled={!unread.length} onClick={() => void markRead(unread.map(item => item.id))}>Mark all read</button>
          <Link href="/me/notifications" title="Notification settings" aria-label="Notification settings" onClick={() => setOpen(false)}><FiSettings /></Link>
          <button title="Install FUTO Life" aria-label="Install FUTO Life" onClick={() => void installApp()}><FiDownload /></button>
        </div>
        {installHelp && <p className="install-help">On iPhone or iPad, open Share and choose Add to Home Screen. On desktop or Android, use your browser’s Install app menu.</p>}
        {error && <p role="alert">{error}</p>}
        {loading ? <LoadingState label="Loading notifications" /> : !items.length ? <p>No notifications yet.</p> :
          <div className="notification-drawer-list">{items.map(item => {
            const Icon = item.notification_type === "message" ? FiMessageCircle : item.notification_type === "call_invite" ? FiPhoneCall :
              item.notification_type.startsWith("friend") ? FiUserPlus : item.notification_type.startsWith("squad") || item.notification_type === "study_nudge" ? FiUsers : FiBell;
            return <Link key={item.id} href={item.target_path?.startsWith("/") && !item.target_path.startsWith("//") ? item.target_path : "/me/notifications"}
              data-unread={!item.read_at} onClick={() => { if (!item.read_at) void markRead([item.id]); setOpen(false); }}>
              <span className="notification-event-icon"><Icon /></span>
              <span><strong>{item.title}</strong><small>{item.summary}</small><time>{new Date(item.created_at).toLocaleString()}</time></span>
              {!item.read_at && <i aria-label="Unread" />}
            </Link>;
          })}</div>}
      </aside>
    </div>}
  </>;
}
