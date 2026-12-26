"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiMic, FiMicOff, FiPhoneCall, FiPhoneOff, FiRefreshCw, FiStopCircle, FiUserPlus, FiVideo, FiVideoOff, FiVolume2, FiX } from "react-icons/fi";
import { createClient } from "@/lib/supabase/client";
import { CampusBrand } from "@/features/community/ui";
import { ProfileAvatar } from "@/features/chats/profile-avatar";
import { useCommunityUser } from "@/features/chats/use-community-user";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";
import { CallIconButton } from "./call-controls";
import { useCallTone } from "./use-call-tone";

type Participant = { id: string; name: string; avatar_url: string | null };
type Call = {
  id: string; media_kind: "audio" | "video"; status: "ringing" | "active" | "ended"; created_by: string;
  conversation_id: string | null; squad_id: string | null; participants: Participant[];
  end_reason: string | null; invitation_status: string | null; ringing_seen: boolean;
  caller: Participant | null; invitees: (Participant & { status: string })[];
};
type Signal = { id: string; sender_id: string; created_at: string; payload: {
  type?: string; description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit;
} };

function VideoTile({ person, stream, self, cameraOff = false }: {
  person: Participant; stream?: MediaStream; self?: boolean; cameraOff?: boolean;
}) {
  const element = useRef<HTMLVideoElement>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  useEffect(() => {
    const video = element.current;
    if (!video) return;
    video.srcObject = stream || null;
    if (stream) void video.play().catch(() => { if (!self) setSoundBlocked(true); });
  }, [stream, cameraOff, self]);
  const video = Boolean(stream?.getVideoTracks().length) && !cameraOff;
  return <article className={`call-tile ${self ? "call-tile-self" : ""}`}>
    <video ref={element} autoPlay playsInline muted={self} className={video ? "" : "call-audio-sink"} />
    {!video && <div className="call-avatar"><ProfileAvatar name={person.name} url={person.avatar_url} size={88} /></div>}
    {soundBlocked && <button className="call-unmute-sound" aria-label="Enable sound" title="Enable sound" onClick={() => {
      void element.current?.play().then(() => setSoundBlocked(false)).catch(() => undefined);
    }}><FiVolume2 /></button>}
    <strong>{self ? "You" : person.name}</strong>
  </article>;
}

export function CallRoom({ callId }: { callId: string }) {
  const supabase = createClient();
  const { user, loading: authLoading } = useCommunityUser();
  const [call, setCall] = useState<Call | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [remote, setRemote] = useState<Record<string, MediaStream>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [failed, setFailed] = useState(false);
  const [connected, setConnected] = useState<string[]>([]);
  const [picker, setPicker] = useState(false);
  const [friends, setFriends] = useState<Participant[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [inviting, setInviting] = useState("");
  const [notice, setNotice] = useState("");
  const isHost = call?.created_by === user?.id;
  useCallTone(Boolean(!failed && (isHost
    ? call?.status === "ringing" && call.ringing_seen && stream
    : call?.status !== "ended" && call?.invitation_status === "invited" && !stream)), !isHost);
  const peers = useRef(new Map<string, RTCPeerConnection>());
  const pendingIce = useRef(new Map<string, RTCIceCandidateInit[]>());
  const local = useRef<MediaStream | null>(null);
  const cursor = useRef<{ time: string; id: string } | null>(null);
  const ice = useRef<RTCIceServer[]>([]);
  const heartbeat = useRef(0);
  const autoStarted = useRef(false);
  const qualityTier = useRef(-1);
  const session = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc("get_call_session", { p_call_id: callId });
    if (loadError) throw loadError;
    if (!data) throw new Error("Call unavailable.");
    setCall(data as Call);
    return data as Call;
  }, [callId, supabase]);
  const send = useCallback(async (id: string, payload: Signal["payload"]) => {
    const { error: sendError } = await supabase.rpc("send_study_call_signal", { p_call_id: callId, p_recipient_id: id, p_payload: payload });
    if (sendError) throw sendError;
  }, [callId, supabase]);
  const closePeer = useCallback((id: string) => {
    const peer = peers.current.get(id);
    if (peer) { peer.onconnectionstatechange = null; peer.close(); peers.current.delete(id); }
    pendingIce.current.delete(id);
    setRemote(old => { const next = { ...old }; delete next[id]; return next; });
    setConnected(old => old.filter(item => item !== id));
  }, []);
  const stop = useCallback(() => {
    for (const id of [...peers.current.keys()]) closePeer(id);
    local.current?.getTracks().forEach(track => track.stop());
    local.current = null; setStream(null); setRemote({}); setPicker(false);
  }, [closePeer]);
  useEffect(() => () => {
    if (local.current) {
      local.current.getTracks().forEach(track => track.stop());
      void supabase.rpc("leave_study_call", { p_call_id: callId });
    }
    for (const peer of peers.current.values()) peer.close();
  }, [callId, supabase]);
  useEffect(() => {
    if (authLoading) return;
    const timer = window.setTimeout(() => {
      if (!user) { setError("Sign in to join this call."); setLoading(false); return; }
      void session().catch(cause => setError(message(cause))).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, user, session]);

  const connect = useCallback(async () => {
    if (!user || local.current) return;
    setBusy(true); setError(""); setFailed(false);
    let media: MediaStream | null = null;
    let joined = false;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone and camera require HTTPS or localhost.");
      media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: call?.media_kind === "video" ? { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } } : false,
      });
      const { error: joinError } = await supabase.rpc("join_study_call", { p_call_id: callId });
      if (joinError) throw joinError;
      joined = true;
      const response = await fetch(`/api/calls/ice?callId=${encodeURIComponent(callId)}`, { cache: "no-store" });
      const config = await response.json() as { iceServers?: RTCIceServer[]; error?: string };
      if (!response.ok || !config.iceServers?.length) throw new Error(config.error || "Could not load call network settings.");
      ice.current = config.iceServers;
      local.current = media; setStream(media); setAudioOn(true); setVideoOn(Boolean(media.getVideoTracks().length));
      heartbeat.current = Date.now(); cursor.current = null;
      const latest = await session();
      await Promise.allSettled(latest.participants.filter(p => p.id !== user.id).map(p => send(p.id, { type: "reconnect" })));
    } catch (cause) {
      media?.getTracks().forEach(track => track.stop());
      if (call?.created_by === user.id) await supabase.rpc("fail_study_call", { p_call_id: callId });
      if (joined) await supabase.rpc("leave_study_call", { p_call_id: callId });
      local.current = null; setStream(null); setFailed(true); setError(message(cause));
      await session().catch(() => undefined);
    } finally { setBusy(false); }
  }, [call?.media_kind, call?.created_by, callId, send, session, supabase, user]);
  useEffect(() => {
    if (!call || loading || autoStarted.current || call.status === "ended") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("start") !== "1" && params.get("answer") !== "1") return;
    autoStarted.current = true;
    const timer = window.setTimeout(() => void connect(), 0);
    return () => window.clearTimeout(timer);
  }, [call, loading, connect]);

  const peerFor = useCallback((id: string) => {
    const existing = peers.current.get(id);
    if (existing) return existing;
    const peer = new RTCPeerConnection({ iceServers: ice.current });
    peers.current.set(id, peer);
    qualityTier.current = -1;
    local.current?.getTracks().forEach(track => peer.addTrack(track, local.current!));
    peer.onicecandidate = event => {
      if (event.candidate) void send(id, { type: "ice", candidate: event.candidate.toJSON() }).catch(cause => setError(message(cause)));
    };
    peer.ontrack = event => {
      const media = event.streams[0] || new MediaStream([event.track]);
      setRemote(old => ({ ...old, [id]: media }));
    };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "connected") setConnected(old => old.includes(id) ? old : [...old, id]);
      if (peer.connectionState === "failed" || peer.connectionState === "disconnected") {
        setConnected(old => old.filter(item => item !== id));
        if (peer.connectionState === "failed") setFailed(true);
      }
    };
    return peer;
  }, [send]);

  useEffect(() => {
    if (!stream || !user) return;
    let alive = true;
    let polling = false;
    let lastState = 0;
    const poll = async () => {
      if (!alive || polling) return;
      polling = true;
      try {
        if (Date.now() - heartbeat.current > 25000) {
          const { error: heartbeatError } = await supabase.rpc("heartbeat_study_call", { p_call_id: callId });
          if (heartbeatError) throw heartbeatError;
          heartbeat.current = Date.now();
        }
        if (Date.now() - lastState > 5000) {
          const latest = await session();
          if (!alive) return;
          if (latest.status === "ended") { stop(); return; }
          const ids = new Set(latest.participants.map(p => p.id));
          for (const id of [...peers.current.keys()]) if (!ids.has(id)) closePeer(id);
          for (const person of latest.participants) {
            if (person.id === user.id || user.id > person.id || peers.current.has(person.id)) continue;
            const peer = peerFor(person.id);
            const offer = await peer.createOffer();
            await peer.setLocalDescription(offer);
            await send(person.id, { type: "offer", description: offer });
          }
          const tier = latest.participants.length > 6 ? 2 : latest.participants.length > 3 ? 1 : 0;
          if (qualityTier.current !== tier) {
            qualityTier.current = tier;
            for (const peer of peers.current.values()) {
              for (const sender of peer.getSenders()) {
                const parameters = sender.getParameters();
                if (!parameters.encodings?.length || !sender.track) continue;
                for (const encoding of parameters.encodings) {
                  encoding.maxBitrate = sender.track.kind === "video" ? [600000, 400000, 250000][tier] : 40000;
                  if (sender.track.kind === "video") encoding.scaleResolutionDownBy = tier === 2 ? 1.5 : 1;
                }
                void sender.setParameters(parameters).catch(() => undefined);
              }
            }
          }
          lastState = Date.now();
        }
        const { data, error: signalError } = await supabase.rpc("get_study_call_signals_after", {
          p_call_id: callId, p_since: cursor.current?.time || null, p_after_id: cursor.current?.id || null,
        });
        if (signalError) throw signalError;
        for (const signal of (data || []) as Signal[]) {
          if (!alive) return;
          const payload = signal.payload;
          if (payload.type === "reconnect") {
            closePeer(signal.sender_id); lastState = 0;
          } else {
            const peer = peerFor(signal.sender_id);
            if (payload.type === "offer" && payload.description) {
              await peer.setRemoteDescription(payload.description);
              for (const candidate of pendingIce.current.get(signal.sender_id) || []) await peer.addIceCandidate(candidate);
              pendingIce.current.delete(signal.sender_id);
              const answer = await peer.createAnswer(); await peer.setLocalDescription(answer);
              await send(signal.sender_id, { type: "answer", description: answer });
            } else if (payload.type === "answer" && payload.description && peer.signalingState === "have-local-offer") {
              await peer.setRemoteDescription(payload.description);
              for (const candidate of pendingIce.current.get(signal.sender_id) || []) await peer.addIceCandidate(candidate);
              pendingIce.current.delete(signal.sender_id);
            } else if (payload.type === "ice" && payload.candidate) {
              if (peer.remoteDescription) await peer.addIceCandidate(payload.candidate);
              else pendingIce.current.set(signal.sender_id, [...(pendingIce.current.get(signal.sender_id) || []), payload.candidate]);
            }
          }
          cursor.current = { time: signal.created_at, id: signal.id };
        }
      } catch (cause) { if (alive) setError(message(cause)); }
      finally { polling = false; }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1800);
    return () => { alive = false; window.clearInterval(timer); };
  }, [stream, user, callId, supabase, session, stop, closePeer, peerFor, send]);

  useEffect(() => {
    if (stream || !call || call.status === "ended") return;
    const timer = window.setInterval(() => void session().catch(cause => setError(message(cause))), 4000);
    return () => window.clearInterval(timer);
  }, [stream, call, session]);

  async function leave(endForEveryone = false) {
    setBusy(true);
    try {
      const { error: leaveError } = await supabase.rpc(endForEveryone ? "end_study_call" : "leave_study_call", { p_call_id: callId });
      if (leaveError) throw leaveError;
      stop(); await session();
    } catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  }
  async function decline() {
    setBusy(true);
    try {
      const { error: declineError } = await supabase.rpc("decline_study_call", { p_call_id: callId });
      if (declineError) throw declineError;
      await session();
    } catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  }
  async function openFriends() {
    setPicker(true); setFriendsLoading(true); setNotice(""); setError("");
    const { data, error: friendError } = await supabase.rpc("list_study_call_friends", { p_call_id: callId });
    if (friendError) setError(friendError.message); else setFriends((data || []) as Participant[]);
    setFriendsLoading(false);
  }
  async function invite(id: string) {
    setInviting(id); setError(""); setNotice("");
    const { error: inviteError } = await supabase.rpc("invite_study_call_friend", { p_call_id: callId, p_friend_id: id });
    if (inviteError) setError(inviteError.message);
    else {
      setFriends(old => old.filter(person => person.id !== id)); setNotice("Invitation sent.");
      void dispatchNotificationPush("call_invite", callId, id);
    }
    setInviting("");
  }
  async function retry() {
    setFailed(false); setError("");
    for (const id of [...peers.current.keys()]) {
      closePeer(id);
      try { await send(id, { type: "reconnect" }); } catch (cause) { setError(message(cause)); }
    }
  }
  const host = call?.created_by === user?.id;
  const ended = call?.status === "ended" || call?.invitation_status === "declined" || call?.invitation_status === "missed";
  const status = ended ? call?.end_reason === "failed" ? "Call failed" :
    call?.end_reason === "no_answer" || call?.end_reason === "declined" || call?.invitation_status === "missed" ? "Not answered" :
      call?.invitation_status === "declined" ? "Call declined" : "Call ended" :
    failed ? "Call failed" : !stream ? "Join call" : call?.status === "ringing" ? (call.ringing_seen ? "Ringing…" : "Calling…") :
      stream && call?.participants.length === 1 ? "Waiting for others" : stream && !connected.length ? "Connecting…" : "Connected";
  const back = call?.squad_id ? "/hub/squads" : call?.conversation_id ? "/chats" : "/hub";
  const incoming = !stream && !ended && !host && call?.invitation_status === "invited";
  return <main className="community-page call-page">
    <CampusBrand />
    <section className="community-card call-stage">
      <header className="call-stage-header">
        <Link className="call-back" href={back} aria-label="Back to conversations"><FiArrowLeft /></Link>
        <div><p className="community-kicker">{call?.media_kind === "video" ? "Video call" : "Audio call"}</p>
          <h1>{loading ? "Call" : incoming ? "Incoming call" : status}</h1>
          {host && call?.status === "ringing" && call.invitees?.length === 1 && <p className="call-stage-context">{call.invitees[0].name}</p>}
        </div>
      </header>
      {call && <div className="call-stage-body">
        {stream && user ? <div className="call-participants">
          <VideoTile person={{ id: user.id, name: "You", avatar_url: user.user_metadata?.avatar_url || null }} stream={stream} self cameraOff={!videoOn} />
          {call.participants.filter(p => p.id !== user.id).map(person =>
            <VideoTile key={person.id} person={person} stream={remote[person.id]} />)}
        </div> : <div className="call-waiting">
          {incoming && call.caller ? <ProfileAvatar name={call.caller.name} url={call.caller.avatar_url} size={88} /> :
            <div className="call-waiting-icon">{call.media_kind === "video" ? <FiVideo /> : <FiPhoneCall />}</div>}
          {incoming && call.caller && <strong>{call.caller.name}</strong>}
          <p>{ended ? status : incoming ? "Answer to join the call" : "Waiting for the call to connect"}</p>
        </div>}
        {stream && !ended && <div className="call-controls">
          <CallIconButton icon={audioOn ? FiMic : FiMicOff} label={audioOn ? "Mute microphone" : "Unmute microphone"} pressed={!audioOn}
            onClick={() => { stream.getAudioTracks().forEach(t => { t.enabled = !audioOn; }); setAudioOn(!audioOn); }} />
          {call.media_kind === "video" && <CallIconButton icon={videoOn ? FiVideo : FiVideoOff} label={videoOn ? "Turn camera off" : "Turn camera on"} pressed={!videoOn}
            onClick={() => { stream.getVideoTracks().forEach(t => { t.enabled = !videoOn; }); setVideoOn(!videoOn); }} />}
          <CallIconButton icon={FiUserPlus} label="Add a friend" onClick={() => void openFriends()} />
          {host && call.participants.length > 2 && <CallIconButton icon={FiStopCircle} label="End call for everyone" disabled={busy}
            onClick={() => { if (window.confirm("End the call for everyone?")) void leave(true); }} />}
          <CallIconButton icon={FiPhoneOff} label={call.conversation_id && call.participants.length <= 2 ? "End call" : "Leave call"} tone="end" disabled={busy} onClick={() => void leave()} />
        </div>}
        {!stream && !ended && <div className="call-controls">
          {incoming && <CallIconButton icon={FiPhoneOff} label="Decline call" tone="end" disabled={busy} onClick={() => void decline()} />}
          <CallIconButton icon={call.media_kind === "video" ? FiVideo : FiPhoneCall} label={incoming ? "Answer call" : "Join call"} tone="answer" disabled={busy} onClick={() => void connect()} />
        </div>}
        {failed && stream && <button className="call-retry" onClick={() => void retry()}><FiRefreshCw /> Retry connection</button>}
      </div>}
      {(loading || busy) && <LoadingState label={busy ? "Connecting call" : "Opening call"} />}
      {error && <p className="call-error" role="alert">{error}</p>}
      {!loading && !call && !error && <p role="alert">Call unavailable.</p>}
    </section>
    {picker && <div className="call-picker-backdrop" onClick={() => setPicker(false)}>
      <section className="community-card call-picker" role="dialog" aria-modal="true" aria-label="Add a friend" onClick={event => event.stopPropagation()}>
        <header><h2>Add a friend</h2><CallIconButton icon={FiX} label="Close friend picker" onClick={() => setPicker(false)} /></header>
        {friendsLoading ? <LoadingState label="Loading friends" /> : !friends.length ? <p>No available friends to invite.</p> :
          friends.map(person => <div className="call-friend" key={person.id}>
            <ProfileAvatar name={person.name} url={person.avatar_url} size={40} /><strong>{person.name}</strong>
            <CallIconButton icon={FiUserPlus} label={`Invite ${person.name}`} disabled={Boolean(inviting)} onClick={() => void invite(person.id)} />
          </div>)}
        {notice && <p role="status">{notice}</p>}{error && <p role="alert" className="call-error">{error}</p>}
      </section>
    </div>}
  </main>;
}

function message(cause: unknown) {
  return cause && typeof cause === "object" && "message" in cause ? String(cause.message) : "Call connection failed.";
}
