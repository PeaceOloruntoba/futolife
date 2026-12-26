import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendWebPush } from "@/lib/push/web-push";

const preferences: Record<string, string> = {
  friend_request: "friend_requests", friend_accepted: "friend_requests", message: "chats",
  call_invite: "calls", study_nudge: "squad_activity", squad_join_request: "squad_activity",
  squad_join_approved: "squad_activity",
};

export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = process.env.NOTIFICATION_WORKER_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!url || !key) return NextResponse.json({ error: "Worker is not configured." }, { status: 503 });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: expiryError } = await db.rpc("expire_pending_call_notifications");
  if (expiryError) return NextResponse.json({ error: expiryError.message }, { status: 500 });
  const { data: ids, error: claimError } = await db.rpc("claim_notification_deliveries");
  if (claimError) return NextResponse.json({ error: claimError.message }, { status: 500 });
  let delivered = 0;
  await Promise.all((ids || []).map(async (id: string) => {
    try {
      const { data: item, error: itemError } = await db.from("notifications")
        .select("id,recipient_id,notification_type,title,summary,target_path").eq("id", id).single();
      if (itemError) throw itemError;
      const preference = preferences[item.notification_type];
      if (preference) {
        const { data: prefs, error: prefError } = await db.from("notification_preferences").select(preference).eq("profile_id", item.recipient_id).maybeSingle();
        if (prefError) throw prefError;
        if (!prefs || (prefs as unknown as Record<string, unknown>)[preference] !== false) {
          const { data: subscriptions, error: subError } = await db.from("web_push_subscriptions")
            .select("id,endpoint,p256dh,auth").eq("profile_id", item.recipient_id);
          if (subError) throw subError;
          await Promise.all((subscriptions || []).map(async subscription => {
            const { data: claim, error: deliveryError } = await db.from("notification_push_deliveries")
              .upsert({ notification_id: id, subscription_id: subscription.id }, { onConflict: "notification_id,subscription_id", ignoreDuplicates: true })
              .select("notification_id").maybeSingle();
            if (deliveryError) throw deliveryError;
            if (!claim) return;
            try {
              const status = await sendWebPush(subscription, { title: item.title, body: item.summary, url: item.target_path, id });
              if (status >= 200 && status < 300) { delivered++; return; }
              if (status === 404 || status === 410) {
                const { error } = await db.from("web_push_subscriptions").delete().eq("id", subscription.id);
                if (error) throw error;
                return;
              }
              throw new Error("Push delivery failed.");
            } catch (cause) {
              await db.from("notification_push_deliveries").delete().eq("notification_id", id).eq("subscription_id", subscription.id);
              throw cause;
            }
          }));
        }
      }
      const { error } = await db.from("notification_delivery_queue").delete().eq("notification_id", id);
      if (error) throw error;
    } catch {
      await db.from("notification_delivery_queue").update({
        claimed_until: null, available_at: new Date(Date.now() + 60_000).toISOString(),
      }).eq("notification_id", id);
    }
  }));
  return NextResponse.json({ processed: ids?.length || 0, delivered });
}
