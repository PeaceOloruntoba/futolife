import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { sendWebPush } from "@/lib/push/web-push";

const preferenceFor: Record<string, "friend_requests" | "chats" | "calls" | "squad_activity"> = {
  friend_request: "friend_requests", friend_accepted: "friend_requests", message: "chats", call_invite: "calls",
  study_nudge: "squad_activity", squad_join_request: "squad_activity", squad_join_approved: "squad_activity",
};
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return NextResponse.json({ error: "Push dispatch is not configured." }, { status: 503 });
  try {
    const body = await request.json() as { notification_type?: string; entity_id?: string; recipient_id?: string };
    const type = body.notification_type || "";
    const entity = body.entity_id || "";
    if (!preferenceFor[type] || !/^[0-9a-f-]{36}$/i.test(entity)) return NextResponse.json({ error: "Invalid notification event." }, { status: 400 });
    const admin = createAdminClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    let query = admin.from("notifications").select("id,recipient_id,title,summary,target_path,created_at")
      .eq("actor_id", user.id).eq("notification_type", type).eq("entity_id", entity).gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
    if (body.recipient_id) query = query.eq("recipient_id", body.recipient_id);
    const { data: notifications, error: notificationsError } = await query;
    if (notificationsError) throw notificationsError;
    let delivered = 0;
    for (const item of notifications || []) {
      const { data: prefs } = await admin.from("notification_preferences").select(preferenceFor[type]).eq("profile_id", item.recipient_id).maybeSingle();
      if (prefs && (prefs as Record<string, unknown>)[preferenceFor[type]] === false) continue;
      const { data: subscriptions } = await admin.from("web_push_subscriptions").select("id,endpoint,p256dh,auth").eq("profile_id", item.recipient_id);
      for (const subscription of subscriptions || []) {
        try {
          const { data: claimed, error: claimError } = await admin.from("notification_push_deliveries").upsert({ notification_id: item.id, subscription_id: subscription.id }, { onConflict: "notification_id,subscription_id", ignoreDuplicates: true }).select("notification_id").maybeSingle();
          if (claimError) throw claimError;
          if (!claimed) continue;
          const status = await sendWebPush(subscription, { title: item.title, body: item.summary, url: item.target_path, id: item.id });
          if (status >= 200 && status < 300) delivered++;
          if (status === 404 || status === 410) await admin.from("web_push_subscriptions").delete().eq("id", subscription.id);
          else if (status < 200 || status >= 300) await admin.from("notification_push_deliveries").delete().eq("notification_id", item.id).eq("subscription_id", subscription.id);
        } catch { await admin.from("notification_push_deliveries").delete().eq("notification_id", item.id).eq("subscription_id", subscription.id); }
      }
    }
    return NextResponse.json({ ok: true, notifications: notifications?.length || 0, delivered });
  } catch (cause) { return NextResponse.json({ error: cause instanceof Error ? cause.message : "Push dispatch failed." }, { status: 400 }); }
}
