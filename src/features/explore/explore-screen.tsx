"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiSettings, FiArrowUp, FiArrowDown, FiArrowLeft, FiArrowRight } from "react-icons/fi";
import type { CampusEngine, CameraView, Direction } from "./campus-engine";

const directions = [
  { name: "forward", Icon: FiArrowUp },
  { name: "left", Icon: FiArrowLeft },
  { name: "right", Icon: FiArrowRight },
  { name: "back", Icon: FiArrowDown },
] as const;

export function ExploreScreen() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<CampusEngine | null>(null);
  const [view, setView] = useState<CameraView>("third");
  const [controls, setControls] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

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
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "m" && !event.repeat && !(event.target instanceof HTMLInputElement)) setControls((open) => !open);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const move = (direction: Direction, active: boolean) => engine.current?.setDirection(direction, active);
  return (
    <main className="explore-screen">
      <div className="campus-canvas" ref={host} />
      {status !== "ready" && <div className="campus-status" role="status">{status === "loading" ? "Loading campus…" : "3D view is unavailable in this browser."}</div>}
      <Link className="explore-logo" href="/" aria-label="FUTO Life home"><Image src="/images/logo.webp" alt="" width={420} height={420} /></Link>
      <Link className="explore-settings" href="/me/controls" aria-label="Game controls"><FiSettings /></Link>
      <div className="camera-switch" role="group" aria-label="Camera view">
        {(["first", "third"] as const).map((option) => (
          <button key={option} type="button" aria-pressed={view === option} onClick={() => setView(option)}>
            {option === "first" ? "First" : "Third"} person view
          </button>
        ))}
      </div>
      <div className="movement-panel">
        <div className="movement-label"><span>Movement</span><button type="button" aria-label="Toggle movement controls" aria-expanded={controls} onClick={() => setControls(!controls)}>M</button><small>Move</small></div>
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
      <p className="sr-only">Move with WASD or arrow keys. Drag the scene to look around. Press M to show or hide movement controls.</p>
    </main>
  );
}
