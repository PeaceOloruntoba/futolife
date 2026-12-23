import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to join calls." }, { status: 401 });
  const callId = new URL(request.url).searchParams.get("callId");
  if (!callId) return NextResponse.json({ error: "Call id is required." }, { status: 400 });
  const { data, error } = await supabase.rpc("get_study_call_state", { p_call_id: callId });
  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  const call = data as { participants?: { id: string }[] } | null;
  if (!call?.participants?.some(participant => participant.id === user.id)) return NextResponse.json({ error: "Join the call before requesting ICE credentials." }, { status: 403 });
  const iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
  const turnUrls = process.env.TURN_SERVER_URLS?.split(",").map(value => value.trim()).filter(Boolean) || [];
  const secret = process.env.TURN_SHARED_SECRET;
  if (turnUrls.length && secret) {
    const expiry = Math.floor(Date.now() / 1000) + 60 * 60;
    const username = `${expiry}:${user.id}`;
    const credential = createHmac("sha1", secret).update(username).digest("base64");
    iceServers.push({ urls: turnUrls, username, credential });
  }
  return NextResponse.json({ iceServers }, { headers: { "Cache-Control": "no-store" } });
}
