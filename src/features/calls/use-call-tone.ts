"use client";

import { useEffect } from "react";

export function useCallTone(active: boolean, incoming: boolean) {
  useEffect(() => {
    if (!active || typeof AudioContext === "undefined") return;
    let context: AudioContext;
    try { context = new AudioContext(); } catch { return; }
    let closed = false;
    const play = () => {
      if (closed || context.state !== "running") return;
      const start = context.currentTime + 0.02;
      for (const offset of incoming ? [0, 0.28] : [0]) {
        const oscillator = context.createOscillator();
        const volume = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = incoming ? 720 : 440;
        volume.gain.setValueAtTime(0, start + offset);
        volume.gain.linearRampToValueAtTime(0.035, start + offset + 0.025);
        volume.gain.linearRampToValueAtTime(0, start + offset + 0.19);
        oscillator.connect(volume); volume.connect(context.destination);
        oscillator.start(start + offset); oscillator.stop(start + offset + 0.2);
        oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
      }
    };
    const resume = () => { if (context.state === "suspended") void context.resume().then(play).catch(() => undefined); };
    play(); resume();
    const timer = window.setInterval(play, 3200);
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
    return () => {
      closed = true; window.clearInterval(timer);
      window.removeEventListener("pointerdown", resume); window.removeEventListener("keydown", resume);
      void context.close().catch(() => undefined);
    };
  }, [active, incoming]);
}
