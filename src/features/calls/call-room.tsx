"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { useCommunityUser } from "@/features/chats/use-community-user";

type Participant = { id: string; name: string; avatar_url: string | null };
type Call = { id: string; room_name: string; media_kind: "audio" | "video"; status: "ringing" | "active" | "ended"; created_by: string; conversation_id: string | null; squad_id: string | null; participants: Participant[] };
type Signal = { id: string; sender_id: string; payload: { type?: string; description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit } };

function VideoTile({ name, stream, muted = false }: { name: string; stream?: MediaStream; muted?: boolean }) {
  const element = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (element.current) element.current.srcObject = stream || null; }, [stream]);
  const hasVideo = Boolean(stream?.getVideoTracks().length);
  return <article className="call-tile">{hasVideo ? <video ref={element} autoPlay playsInline muted={muted} /> : <><video className="call-audio-sink" ref={element} autoPlay playsInline muted={muted} /><div className="call-avatar"><Avatar name={name} size={84} /></div></>}<strong>{name}{muted ? " · You" : ""}</strong></article>;
}

export function CallRoom({ callId }: { callId: string }) {
  const supabase = createClient();
  const { user, loading: authLoading } = useCommunityUser();
  const [call, setCall] = useState<Call | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([{ urls: "stun:stun.l.google.com:19302" }]);
  const peers = useRef(new Map<string, RTCPeerConnection>());
  const pendingIce = useRef(new Map<string, RTCIceCandidateInit[]>());
  const seenSignals = useRef(new Set<string>());
  const lastHeartbeat = useRef(0);
  const localRef = useRef<MediaStream | null>(null);
  useEffect(() => () => {
    if (localRef.current) {
      localRef.current.getTracks().forEach(track => track.stop());
      void supabase.rpc("leave_study_call", { p_call_id: callId });
    }
  }, [callId, supabase]);

  const refreshCall = useCallback(async () => {
    const { data, error: stateError } = await supabase.rpc("get_study_call_state", { p_call_id: callId });
    if (stateError) throw stateError;
    setCall(data as Call);
    return data as Call;
  }, [callId, supabase]);
  useEffect(() => {
    if (authLoading) return;
    const timer = window.setTimeout(() => {
      if (!user) { setError("Sign in to join this call."); setLoading(false); return; }
      void refreshCall().catch(cause => setError(cause instanceof Error ? cause.message : "Call unavailable.")).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, user, refreshCall]);

  const sendSignal = useCallback(async (recipientId: string, payload: Signal["payload"]) => {
    const { error: signalError } = await supabase.rpc("send_study_call_signal", { p_call_id: callId, p_recipient_id: recipientId, p_payload: payload });
    if (signalError) setError(signalError.message);
  }, [callId, supabase]);

  const createPeer = useCallback((remoteId: string, iceServers: RTCIceServer[]) => {
    const existing = peers.current.get(remoteId);
    if (existing) return existing;
    const connection = new RTCPeerConnection({ iceServers, iceCandidatePoolSize: 2 });
    peers.current.set(remoteId, connection);
    localRef.current?.getTracks().forEach(track => connection.addTrack(track, localRef.current!));
    connection.onicecandidate = event => { if (event.candidate) void sendSignal(remoteId, { type: "ice", candidate: event.candidate.toJSON() }); };
    connection.ontrack = event => {
      const stream = event.streams[0] || new MediaStream([event.track]);
      setRemoteStreams(old => ({ ...old, [remoteId]: stream }));
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed") setError("A participant’s connection failed. Check network permissions or TURN configuration.");
      if (connection.connectionState === "closed" || connection.connectionState === "disconnected") setRemoteStreams(old => { const next = { ...old }; delete next[remoteId]; return next; });
    };
    return connection;
  }, [sendSignal]);

  const connect = async () => {
    if (!user || connecting) return;
    setConnecting(true); setError("");
    try {
      const { error: joinError } = await supabase.rpc("join_study_call", { p_call_id: callId });
      if (joinError) throw joinError;
      const response = await fetch(`/api/calls/ice?callId=${encodeURIComponent(callId)}`, { cache: "no-store" });
      const config = await response.json() as { iceServers?: RTCIceServer[]; error?: string };
      if (!response.ok || config.error) throw new Error(config.error || "Could not load call network settings.");
      if (config.iceServers?.length) setIceServers(config.iceServers);
      const wantsVideo = call?.media_kind === "video";
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: wantsVideo ? { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } } : false });
      localRef.current = stream; setLocalStream(stream); setAudioOn(true); setVideoOn(wantsVideo);
      lastHeartbeat.current = Date.now();
      await refreshCall();
    } catch (cause) {
      await supabase.rpc("leave_study_call", { p_call_id: callId });
      setError(cause instanceof Error ? cause.message : "Could not connect to the call.");
    } finally { setConnecting(false); }
  };

  useEffect(() => {
    if (!localStream || !user) return;
    let alive = true;
    const ensureOffers = async (latest: Call) => {
      for (const participant of latest.participants) {
        if (!alive || participant.id === user.id || user.id > participant.id || peers.current.has(participant.id)) continue;
        const connection = createPeer(participant.id, iceServers);
        try {
          const offer = await connection.createOffer(); await connection.setLocalDescription(offer);
          await sendSignal(participant.id, { type: "offer", description: offer });
        } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start a peer connection."); }
      }
    };
    const poll = async () => {
      try {
        const latest = await refreshCall();
        if (latest.status === "ended") { setError("This call has ended."); peers.current.forEach(connection => connection.close()); peers.current.clear(); localStream.getTracks().forEach(track => track.stop()); setRemoteStreams({}); setLocalStream(null); localRef.current = null; return; }
        if (Date.now() - lastHeartbeat.current > 25_000) {
          const { error: heartbeatError } = await supabase.rpc("heartbeat_study_call", { p_call_id: callId });
          if (heartbeatError) throw heartbeatError;
          lastHeartbeat.current = Date.now();
        }
        const activeIds = new Set(latest.participants.map(item => item.id));
        peers.current.forEach((connection, peerId) => { if (!activeIds.has(peerId)) { connection.close(); peers.current.delete(peerId); } });
        await ensureOffers(latest);
        const { data, error: signalError } = await supabase.rpc("get_study_call_signals", { p_call_id: callId });
        if (signalError) throw signalError;
        for (const signal of (data || []) as Signal[]) {
          if (seenSignals.current.has(signal.id) || signal.sender_id === user.id) continue;
          seenSignals.current.add(signal.id);
          const connection = createPeer(signal.sender_id, iceServers);
          const payload = signal.payload;
          if (payload.type === "offer" && payload.description) {
            await connection.setRemoteDescription(payload.description);
            const queued = pendingIce.current.get(signal.sender_id) || [];
            for (const candidate of queued) await connection.addIceCandidate(candidate);
            pendingIce.current.delete(signal.sender_id);
            const answer = await connection.createAnswer(); await connection.setLocalDescription(answer);
            await sendSignal(signal.sender_id, { type: "answer", description: answer });
          } else if (payload.type === "answer" && payload.description && !connection.currentRemoteDescription) {
            await connection.setRemoteDescription(payload.description);
            const queued = pendingIce.current.get(signal.sender_id) || [];
            for (const candidate of queued) await connection.addIceCandidate(candidate);
            pendingIce.current.delete(signal.sender_id);
          } else if (payload.type === "ice" && payload.candidate) {
            if (connection.remoteDescription) await connection.addIceCandidate(payload.candidate);
            else pendingIce.current.set(signal.sender_id, [...(pendingIce.current.get(signal.sender_id) || []), payload.candidate]);
          }
        }
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Call connection was interrupted."); }
    };
    void poll(); const timer = window.setInterval(() => void poll(), 900);
    return () => { alive = false; window.clearInterval(timer); };
  }, [callId, createPeer, iceServers, localStream, refreshCall, sendSignal, supabase, user]);

  async function leave(endForEveryone: boolean) {
    setConnecting(true);
    await supabase.rpc(endForEveryone ? "end_study_call" : "leave_study_call", { p_call_id: callId });
    peers.current.forEach(connection => connection.close()); peers.current.clear();
    localStream?.getTracks().forEach(track => track.stop()); localRef.current = null; setLocalStream(null);
    setConnecting(false);
  }
  const host = Boolean(user && call?.created_by === user.id);
  const participantIds = new Set(call?.participants.map(item => item.id) || []);
  return <main className="community-page call-page"><CampusBrand /><CommunityHeading eyebrow={call && !call.conversation_id ? "Study together / Group call" : "Chats / Call"} title={call?.media_kind === "audio" ? "Audio call" : "Video call"} description={call ? `${call.participants.length} of 6 participants` : "Secure member call"} action={<Link className="community-secondary" href={call?.squad_id ? "/hub/squads" : call?.conversation_id ? "/chats" : "/hub"}>← Back</Link>} />
    {loading ? <p role="status">Loading call…</p> : call ? <section className="community-card call-shell">
      {call.status === "ended" && <p>This call has ended.</p>}
      {!localStream && call.status !== "ended" && <div className="call-invitation"><p className="community-kicker">{host ? "Your call is ready" : "You have been invited"}</p><h2>{host ? "Waiting for your group" : "Join this call?"}</h2><p>Microphone{call.media_kind === "video" ? " and camera" : ""} access starts when you join.</p><button className="community-primary" disabled={connecting} onClick={() => void connect()}>{connecting ? "Connecting…" : "Join call"}</button>{!host && <button className="community-secondary" disabled={connecting} onClick={() => void supabase.rpc("decline_study_call", { p_call_id: callId }).then(() => setError("Call declined."))}>Decline</button>}</div>}
      {localStream && <><div className="call-participants">{<VideoTile name="You" stream={localStream} muted />}{call.participants.filter(person => person.id !== user?.id && participantIds.has(person.id)).map(person => <VideoTile key={person.id} name={person.name} stream={remoteStreams[person.id]} />)}</div>
        <div className="call-controls"><button className="community-secondary" onClick={() => { const next = !audioOn; localStream.getAudioTracks().forEach(track => { track.enabled = next; }); setAudioOn(next); }}>{audioOn ? "Mute microphone" : "Unmute microphone"}</button>{call.media_kind === "video" && <button className="community-secondary" onClick={() => { const next = !videoOn; localStream.getVideoTracks().forEach(track => { track.enabled = next; }); setVideoOn(next); }}>{videoOn ? "Turn camera off" : "Turn camera on"}</button>}<button className="call-end-button" disabled={connecting} onClick={() => void leave(host)}>{host ? "End call for everyone" : "Leave call"}</button></div></>}
      {error && <p className="call-error" role="alert">{error}</p>}
    </section> : <p className="call-error" role="alert">{error || "Call unavailable."}</p>}
  </main>;
}
