"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CampusMap } from "./campus-map";
import { campusPlaces, type CampusPlace } from "./places";

type Filter = "All" | "Academic" | "Hostel" | "Landmark";
const filters: { value: Filter; label: string }[] = [
  { value: "All", label: "All" }, { value: "Academic", label: "Academic" },
  { value: "Hostel", label: "Hostels" }, { value: "Landmark", label: "Landmarks" },
];

export function CampusNavigation({ initialPlace }: { initialPlace?: CampusPlace }) {
  const [selected, setSelected] = useState<CampusPlace | undefined>(initialPlace ?? campusPlaces[0]);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [route, setRoute] = useState(false);
  const [detail, setDetail] = useState(Boolean(initialPlace));
  const places = campusPlaces.filter(place => (filter === "All" || place.category === filter) && place.name.toLowerCase().includes(query.trim().toLowerCase()));

  function select(place: CampusPlace) {
    setSelected(place);
    setRoute(false);
    setDetail(false);
  }

  function changeFilter(value: Filter) {
    setFilter(value);
    setRoute(false);
    setDetail(false);
    setSelected(undefined);
  }

  return (
    <main className="campus-navigation">
      <Link href="/explore" className="map-brand" aria-label="FUTO Life campus"><Image src="/images/logo.webp" width={64} height={64} alt="" /></Link>
      <header className="map-heading">
        <h1>Campus navigation</h1>
        <Link className="map-back" href="/explore">←  Back to campus</Link>
      </header>
      <div className="map-workspace">
        <CampusMap selected={selected} route={route} onSelect={select} />
        <section className="map-panel" aria-label={route ? "Walking route" : "Campus directory"}>
          {route && selected?.point ? (
            <>
              <p className="map-eyebrow">Walking route</p>
              <h2>{selected.name}</h2>
              <div className="route-summary">◷  {selected.minutes} min  •  {selected.distance} m</div>
              <ol className="route-steps">
                {["Start from your position", "Follow the campus road east", selected.finalStep].map((step, index) => <li key={step}>{String(index + 1).padStart(2, "0")}  /  {step}</li>)}
              </ol>
              <p className="map-note">Illustrative route, not verified walking directions.</p>
              <button className="map-secondary panel-action" onClick={() => setRoute(false)}>Clear route</button>
            </>
          ) : detail && selected ? (
            <>
              <p className="map-eyebrow">Campus directory / Place details</p>
              <h2>{selected.name}</h2>
              <p className="map-note">{selected.category} · {selected.point ? "On map" : "Unmapped"}</p>
              <p className="map-detail-copy">{selected.point ? "Preview an illustrative walking route to this place." : "This place is listed in the directory. Directions will be available when its location is mapped."}</p>
              <button className="map-secondary panel-action" onClick={() => { setDetail(false); setSelected(undefined); }}>Back to directory</button>
              {selected.point && <button className="map-primary" onClick={() => setRoute(true)}>Preview directions  →</button>}
            </>
          ) : (
            <>
              <p className="map-eyebrow">FUTO Campus  /  Directory</p>
              <h2>Campus directory</h2>
              <input className="map-search" type="search" aria-label="Search campus directory" placeholder="⌕  Search buildings, hostels and places" value={query} onChange={event => { setQuery(event.target.value); setRoute(false); }} />
              <div className="map-filters" aria-label="Filter places">
                {filters.map(item => <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => changeFilter(item.value)}>{item.label}</button>)}
              </div>
              <div className="map-place-list">
                {places.length === 0 && <p className="map-note">No places match your search.</p>}
                {places.map(place => (
                  <div className="map-place" key={place.slug} data-selected={selected?.slug === place.slug}>
                    <button className="place-select" onClick={() => select(place)}><span>⌖  {place.name}</span><small>{place.category}  ·  {place.point ? "On map" : "Unmapped"}</small></button>
                    <Link href={`/map/directory/${place.slug}`} aria-label={`View ${place.name} details`}>↗</Link>
                  </div>
                ))}
              </div>
              <p className="map-note">Unmapped places are searchable but don’t have directions.</p>
              {selected?.point && places.some(place => place.slug === selected.slug) ? (
                <button className="map-primary panel-action" onClick={() => setRoute(true)}>Preview directions  →</button>
              ) : filter !== "All" || query ? (
                <button className="map-secondary panel-action" onClick={() => { setFilter("All"); setQuery(""); setSelected(campusPlaces[0]); }}>Clear filter</button>
              ) : null}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
