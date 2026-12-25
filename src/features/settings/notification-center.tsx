"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Toggle } from "@/features/community/ui";
import { useCommunityUser } from "@/features/chats/use-community-user";

type Item = { id: string; title: string; summary: string; target_path: string; created_at: string; read_at: string | null };
type NotificationPrefs = { friend_requests: boolean; chats: boolean; calls: boolean; squad_activity: boolean };
const defaults: NotificationPrefs = { friend_requests: true, chats: true, calls: true, squad_activity: true };
function applicationServerKey(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

export function NotificationCenter() {
  const { user } = useCommunityUser();
  const [items, setItems] = useState<Item[]>([]);
  const [prefs, setPrefs] = useState(defaults);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [moreBusy, setMoreBusy] = useState(false);
  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    const supabase = createClient();
    const [{ data: notifications, error: notificationsError }, { data: settings }] = await Promise.all([
      supabase.from("notifications").select("id,title,summary,target_path,created_at,read_at").eq("recipient_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, 4),
      supabase.from("notification_preferences").select("friend_requests,chats,calls,squad_activity").eq("profile_id", user.id).maybeSingle(),
    ]);
    if (notificationsError) setError(notificationsError.message);
    else { setItems((notifications || []) as Item[]); setHasMore((notifications || []).length === 5); }
    if (settings) setPrefs({ ...defaults, ...settings });
    if ("serviceWorker" in navigator && "PushManager" in window) {
      const registration = await navigator.serviceWorker.getRegistration();
      setPushEnabled(Boolean(await registration?.pushManager.getSubscription()));
    }
    setLoading(false);
  }, [user]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    const channel = supabase.channel(`notifications:${user.id}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${user.id}` }, () => void load()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, user]);

  async function loadMore() {
    if (!user || moreBusy) return;
    setMoreBusy(true);
    const { data, error: nextError } = await createClient().from("notifications")
      .select("id,title,summary,target_path,created_at,read_at").eq("recipient_id", user.id)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(items.length, items.length + 4);
    if (nextError) setError(nextError.message);
    else {
      const next = (data || []) as Item[];
      const fresh = next.filter(item => !items.some(row => row.id === item.id));
      setItems(old => [...old, ...fresh]);
      setHasMore(next.length === 5);
    }
    setMoreBusy(false);
  }

  async function updatePreference(key: keyof NotificationPrefs, value: boolean) {
    if (!user) return;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    const { error: saveError } = await createClient().from("notification_preferences").upsert({ profile_id: user.id, ...next, updated_at: new Date().toISOString() }, { onConflict: "profile_id" });
    if (saveError) { setError(saveError.message); setPrefs(prefs); }
    else setStatus("Notification preference saved.");
  }
  async function togglePush() {
    if (!user || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { setError("This browser does not support web push notifications."); return; }
    setBusy(true); setError(""); setStatus("");
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      if (pushEnabled) {
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await fetch("/api/push/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "remove", subscription: subscription.toJSON() }) });
          await subscription.unsubscribe();
        }
        setPushEnabled(false); setStatus("Browser push notifications turned off.");
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") throw new Error("Allow notifications in your browser to enable push.");
        const response = await fetch("/api/push/vapid");
        const key = await response.json() as { publicKey?: string; error?: string };
        if (!response.ok || !key.publicKey) throw new Error(key.error || "Web push is not configured yet.");
        const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationServerKey(key.publicKey) });
        const saved = await fetch("/api/push/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", subscription: subscription.toJSON() }) });
        if (!saved.ok) { const body = await saved.json(); throw new Error(body.error || "Could not save this browser subscription."); }
        setPushEnabled(true); setStatus("Browser push notifications enabled.");
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update push notifications."); }
    finally { setBusy(false); }
  }
  async function markRead(item: Item) {
    if (!user || item.read_at) return;
    const readAt = new Date().toISOString();
    setItems(old => old.map(row => row.id === item.id ? { ...row, read_at: readAt } : row));
    const { error: updateError } = await createClient().from("notifications").update({ read_at: readAt }).eq("id", item.id).eq("recipient_id", user.id);
    if (updateError) { setError(updateError.message); await load(); }
  }
  return <section className="notification-center">
    <p className="community-kicker">Delivery</p>
    <div className="notification-pref-list">
      <Toggle label="Friend requests and responses" checked={prefs.friend_requests} onChange={value => void updatePreference("friend_requests", value)} />
      <Toggle label="Chat messages" checked={prefs.chats} onChange={value => void updatePreference("chats", value)} />
      <Toggle label="Calls" checked={prefs.calls} onChange={value => void updatePreference("calls", value)} />
      <Toggle label="Squad activity and nudges" checked={prefs.squad_activity} onChange={value => void updatePreference("squad_activity", value)} />
    </div>
    <button className="community-secondary" disabled={busy} onClick={() => void togglePush()}>{busy ? "Updating…" : pushEnabled ? "Turn off browser push" : "Enable browser push"}</button>
    {error && <p role="alert" className="notification-error">{error}</p>}{status && <p role="status">{status}</p>}
    <details className="settings-notification-history">
    <summary className="community-kicker notification-inbox-title">Recent notifications</summary>
    {loading ? <LoadingState label="Loading notifications" /> : items.length ? <div className="notification-list">{items.map(item => <article className="notification-item" data-unread={!item.read_at} key={item.id}>
      <div><strong>{item.title}</strong><p>{item.summary}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
      <Link href={item.target_path || "/me/notifications"} onClick={() => void markRead(item)}>Open →</Link>
    </article>)}</div> : <p>No notifications yet.</p>}
    {hasMore && <button className="community-secondary notification-more" disabled={moreBusy} onClick={() => void loadMore()}>{moreBusy ? <span className="button-spinner" aria-label="Please wait" /> : "Load more"}</button>}
    </details>
  </section>;
}
