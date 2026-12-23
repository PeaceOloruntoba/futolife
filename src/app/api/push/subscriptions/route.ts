import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to manage push notifications." }, { status: 401 });
  try {
    const body = await request.json() as { action?: string; subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } } };
    if (body.action === "remove") {
      const endpoint = body.subscription?.endpoint;
      if (typeof endpoint !== "string") return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
      const { error } = await supabase.from("web_push_subscriptions").delete().eq("profile_id", user.id).eq("endpoint", endpoint);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    const endpoint = body.subscription?.endpoint;
    const p256dh = body.subscription?.keys?.p256dh;
    const auth = body.subscription?.keys?.auth;
    if (body.action !== "save" || typeof endpoint !== "string" || !endpoint.startsWith("https://") || typeof p256dh !== "string" || typeof auth !== "string") {
      return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
    }
    const { error } = await supabase.from("web_push_subscriptions").upsert({ profile_id: user.id, endpoint, p256dh, auth, updated_at: new Date().toISOString() }, { onConflict: "endpoint" });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (cause) { return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not save push subscription." }, { status: 400 }); }
}
