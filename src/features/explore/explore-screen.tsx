"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/features/settings/preferences";
import { createClient } from "@/lib/supabase/client";
import { AuthPrompt } from "@/components/auth/auth-prompt";
import { FiSettings, FiEye, FiUser, FiArrowUp, FiArrowDown, FiArrowLeft, FiArrowRight } from "react-icons/fi";
import type { CampusEngine, CameraView, Direction } from "./campus-engine";

const directions = [
  { name: "forward", Icon: FiArrowUp },
  { name: "left", Icon: FiArrowLeft },
  { name: "right", Icon: FiArrowRight },
  { name: "back", Icon: FiArrowDown },
] as const;

export function ExploreScreen() {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<CampusEngine | null>(null);
  const [view, setView] = useState<CameraView>("third");
  const preferences = usePreferences();
  const controls = preferences.directional;
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  useEffect(() => {
    let active = true;
    try { void createClient().auth.getUser().then(({ data }) => { if (active) setSignedIn(Boolean(data.user)); }); }
    catch { setSignedIn(false); }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    import("./campus-engine").then(({ CampusEngine }) => {
      if (cancelled || !host.current) return;
      try {
        engine.current = new CampusEngine(host.current);
        setStatus("ready");
      } catch {
        setStatus("unavailable");
      }
    }).catch(() => { if (!cancelled) setStatus("unavailable"); });
    return () => { cancelled = true; engine.current?.dispose(); engine.current = null; };
  }, []);

  useEffect(() => { engine.current?.setView(view); }, [view, status]);
  useEffect(() => { engine.current?.setPreferences(preferences.quality, preferences.doubleClick); }, [preferences, status]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.repeat || event.target instanceof HTMLInputElement) return;
      if (event.key.toLowerCase() === "m") router.push("/map");
      if (event.key.toLowerCase() === "c") setView(current => current === "first" ? "third" : "first");
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [router]);

  const move = (direction: Direction, active: boolean) => engine.current?.setDirection(direction, active);
  return (
    <main className={`explore-screen ${preferences.tint ? "explore-tint" : ""} ${preferences.grain ? "explore-grain" : ""}`}>
      <div className="campus-canvas" ref={host} />
      {status !== "ready" && <div className="campus-status" role="status">{status === "loading" ? "Loading campus…" : "3D view is unavailable in this browser."}</div>}
      <Link className="explore-logo" href="/" aria-label="FUTO Life home"><Image src="/images/logo.webp" alt="" width={420} height={420} /></Link>
      <div className="camera-switch" role="group" aria-label="Camera and explore controls">
        {(["first", "third"] as const).map((option) => (
          <button key={option} type="button" aria-label={option === "first" ? "First person view" : "Third person view"}
            title={option === "first" ? "First person view" : "Third person view"} aria-pressed={view === option} onClick={() => setView(option)}>
            {option === "first" ? <FiEye /> : <FiUser />}
          </button>
        ))}
      <button type="button" aria-label="Game controls" title="Game controls" onClick={async () => {
        if (signedIn === true) { router.push("/me/controls"); return; }
        if (signedIn === null) {
          try { const { data } = await createClient().auth.getUser(); if (data.user) { setSignedIn(true); router.push("/me/controls"); return; } }
          catch { /* Guests can still explore without account settings. */ }
        }
        setShowAuthPrompt(true);
      }}><FiSettings /></button>
      </div>
      <div className="movement-panel">
        <div className="movement-label"><span>Movement</span><button type="button" aria-label="Open campus map" onClick={() => router.push("/map")}>M</button><small>Map</small></div>
        {controls && <div className="direction-pad">
          {directions.map(({ name, Icon }) => (
            <button key={name} className={`direction-${name}`} type="button" aria-label={`Move ${name}`}
              onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move(name, true); }}
              onPointerUp={() => move(name, false)} onPointerCancel={() => move(name, false)} onLostPointerCapture={() => move(name, false)}
              onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); move(name, true); } }}
              onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") move(name, false); }}
              onBlur={() => move(name, false)}><Icon /></button>
          ))}
        </div>}
      </div>
      <p className="sr-only">Move with WASD or arrow keys. Drag to look around. Press M for the map or C to change camera.</p>
      {showAuthPrompt && <AuthPrompt next="/me/controls" onClose={() => setShowAuthPrompt(false)} />}
    </main>
  );
}
