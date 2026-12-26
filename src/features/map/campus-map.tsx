"use client";

import { useRef, useState, type PointerEvent } from "react";
import { campusPlaces, userPoint, type CampusPlace } from "./places";

type Props = {
  selected: CampusPlace | undefined;
  route: boolean;
  onSelect: (place: CampusPlace) => void;
};

export function CampusMap({ selected, route, onSelect }: Props) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const map = useRef<HTMLDivElement>(null);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !map.current) return;
    const { width, height } = map.current.getBoundingClientRect();
    const maxX = width * (zoom - 1) / 2;
    const maxY = height * (zoom - 1) / 2;
    const clamp = (n: number, max: number) => Math.max(-max, Math.min(max, n));
    setOffset({ x: clamp(drag.current.ox + event.clientX - drag.current.x, maxX), y: clamp(drag.current.oy + event.clientY - drag.current.y, maxY) });
  }

  function changeZoom(value: number) {
    setZoom(Math.max(1, Math.min(3, value)));
    setOffset({ x: 0, y: 0 });
  }

  const destination = selected?.point;
  const routePath = destination ? `M ${userPoint[0]} ${userPoint[1]} Q 32 56 39 53 Q ${destination[0]} 49 ${destination[0]} ${destination[1]}` : "";

  return (
    <div className="campus-map" ref={map} aria-label="Illustrative campus map">
      <div className="campus-map-interaction" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <div className="campus-map-plane" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>
          {route && destination && <svg className="map-route-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={routePath} className="route-outline" /><path d={routePath} className="route-dashes" /></svg>}
          <span className="map-marker map-you" style={{ left: `${userPoint[0]}%`, top: `${userPoint[1]}%` }}>● You</span>
          {campusPlaces.filter(place => place.point).map(place => (
            <button key={place.slug} type="button" className="map-marker" aria-pressed={selected?.slug === place.slug} style={{ left: `${place.point![0]}%`, top: `${place.point![1]}%` }} onClick={() => onSelect(place)}>
              {selected?.slug === place.slug ? "▣" : "⌖"} {place.name}
            </button>
          ))}
        </div>
      </div>
      <div className="map-tools" aria-label="Map controls">
        <button type="button" title="Reset north and zoom" onClick={() => changeZoom(1)}>N</button>
        <button type="button" aria-label="Zoom in" onClick={() => changeZoom(zoom + .5)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => changeZoom(zoom - .5)}>−</button>
        <button type="button" aria-label="Reset map view" onClick={() => changeZoom(1)}>⌖</button>
      </div>
      <div className="map-legend"><span>● You</span><span>◇ Places</span><span>┄ Route</span></div>
    </div>
  );
}
