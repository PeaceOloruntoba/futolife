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
  const cloudflareKeyId = process.env.CLOUDFLARE_TURN_KEY_ID;
  const cloudflareKeySecret = process.env.CLOUDFLARE_TURN_KEY_SECRET;
  if (cloudflareKeyId || cloudflareKeySecret) {
    if (!cloudflareKeyId || !cloudflareKeySecret) {
      return NextResponse.json({ error: "TURN configuration is incomplete." }, { status: 503 });
    }
    try {
      const response = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(cloudflareKeyId)}/credentials/generate-ice-servers`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cloudflareKeySecret}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: 86400 }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("TURN credential request failed.");
      const result = await response.json() as { iceServers?: RTCIceServer[] };
      if (!Array.isArray(result.iceServers) || !result.iceServers.some(server =>
        (Array.isArray(server.urls) ? server.urls : [server.urls]).some(url => /^turns?:/.test(url)) && server.username && server.credential
      )) throw new Error("TURN credentials were missing.");
      return NextResponse.json({ iceServers: result.iceServers }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      return NextResponse.json({ error: "Could not obtain TURN credentials. Please try again." }, { status: 503 });
    }
  }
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
