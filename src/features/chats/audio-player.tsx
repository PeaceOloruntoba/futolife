"use client";

import { useRef, useState } from "react";
import { FiPause, FiPlay, FiVolume2, FiVolumeX } from "react-icons/fi";

function durationLabel(seconds: number) {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function AudioPlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState(false);
  async function toggle() {
    if (!audio.current) return;
    if (audio.current.paused) {
      try { await audio.current.play(); setError(false); } catch { setError(true); }
    } else audio.current.pause();
  }
  return <div className="chat-audio-player">
    <audio ref={audio} src={src} preload="metadata" onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
      onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setError(true)} />
    <button type="button" className="audio-play" aria-label={playing ? "Pause audio" : "Play audio"} onClick={() => void toggle()}>{playing ? <FiPause /> : <FiPlay />}</button>
    <div className="audio-progress">
      <input type="range" aria-label="Seek audio" min={0} max={duration || 1} step={0.1} value={Math.min(time, duration || 1)}
        style={{ backgroundSize: `${duration ? time / duration * 100 : 0}% 100%` }}
        onChange={e => { const next = Number(e.target.value); if (audio.current) audio.current.currentTime = next; setTime(next); }} />
      <small>{durationLabel(time)} / {durationLabel(duration)}</small>
    </div>
    <button type="button" className="audio-speed" aria-label={`Playback speed ${speed}`} onClick={() => {
      const next = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
      if (audio.current) audio.current.playbackRate = next;
      setSpeed(next);
    }}>{speed}×</button>
    <button type="button" className="audio-mute" aria-label={muted ? "Unmute audio" : "Mute audio"} onClick={() => {
      if (audio.current) audio.current.muted = !muted; setMuted(!muted);
    }}>{muted ? <FiVolumeX /> : <FiVolume2 />}</button>
    {error && <small role="alert">Audio could not play.</small>}
  </div>;
}
