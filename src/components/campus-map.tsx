"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiMapPin, FiSearch, FiX } from "react-icons/fi";
import type { CampusLocation } from "@/lib/locations";

type Position = [number, number];
type Feature = { type: string; id?: string; properties?: { name?: string; category?: string; source?: string; position_type?: string }; geometry?: { type: string; coordinates: Position[] | Position[][] | Position[][][] } };
type CampusGeo = { name?: string; features: Feature[] };
type MapPlace = { name: string; category: string; point: Position | null; geometry?: Feature["geometry"]; confidence: string };
const categories = ["All", "Academic", "Hostels", "Landmarks"];
const bounds = { west: 6.9778, east: 6.9982, south: 5.3794, north: 5.3942 };
const w = 1000, h = 640;
function project([lon, lat]: Position) {
  const x = (lon - bounds.west) / (bounds.east - bounds.west) * w;
  const y = (bounds.north - lat) / (bounds.north - bounds.south) * h;
  return [x, y] as const;
}
function nameMatch(a: string, b: string) { return a.toLowerCase().replace(/futo|the|building|complex|\s+/g, "").includes(b.toLowerCase().replace(/futo|the|building|complex|\s+/g, "")) || b.toLowerCase().replace(/futo|the|building|complex|\s+/g, "").includes(a.toLowerCase().replace(/futo|the|building|complex|\s+/g, "")); }

export function CampusMap() {
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [geo, setGeo] = useState<CampusGeo | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<MapPlace | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/locations", { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject()), fetch("/campus/futo-campus-detailed-gis.geojson").then(r => r.ok ? r.json() : Promise.reject())])
      .then(([inventory, campus]) => { if (active) { setLocations(inventory.locations ?? []); setGeo(campus); } })
      .catch(() => { if (active) setGeo({ features: [] }); });
    return () => { active = false; };
  }, []);

  const places = useMemo(() => {
    const features = (geo?.features ?? []).filter(f => f.geometry && f.properties?.name && f.geometry.type !== "LineString");
    const mapped = features.map(f => {
      const geometry = f.geometry!;
      const ring = geometry.type === "Polygon" ? (geometry.coordinates as Position[][][])[0] : null;
      const point = geometry.type === "Point" ? geometry.coordinates as Position : ring?.reduce((acc, p) => [acc[0] + p[0] / ring.length, acc[1] + p[1] / ring.length] as Position, [0, 0] as Position) ?? null;
      const record = locations.find(item => nameMatch(item.name, f.properties!.name!));
      return { name: record?.name ?? f.properties!.name!, category: record?.category ?? f.properties?.category ?? (f.properties?.name?.includes("Gate") || f.properties?.name?.includes("Roundabout") ? "Landmark" : "Academic"), point, geometry, confidence: "Provisional map data" };
    });
    const unplaced = locations.filter(location => !mapped.some(place => nameMatch(place.name, location.name))).map(location => ({ name: location.name, category: location.category, point: typeof location.longitude === "number" && typeof location.latitude === "number" ? [location.longitude, location.latitude] as Position : null, confidence: "Position not confirmed" }));
    return [...mapped, ...unplaced];
  }, [geo, locations]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return places.filter(place => (!term || `${place.name} ${place.category}`.toLowerCase().includes(term)) && (category === "All" || (category === "Landmarks" ? /gate|roundabout|landmark/i.test(`${place.name} ${place.category}`) : category === "Hostels" ? /hostel/i.test(`${place.name} ${place.category}`) : /academic|library|seet|senate/i.test(`${place.name} ${place.category}`)))).sort((a,b)=>Number(!/main library/i.test(a.name))-Number(!/main library/i.test(b.name)));
  }, [places, query, category]);
  const roadFeatures = (geo?.features ?? []).filter(f => f.geometry?.type === "LineString");
  const mappedCount = places.filter(place => place.geometry || (place.point && place.point[0] >= bounds.west && place.point[0] <= bounds.east && place.point[1] >= bounds.south && place.point[1] <= bounds.north)).length;
  const searchMiss = Boolean(query.trim()) && visible.length === 0;
  const previewCoordinates = selected?.point ? [
    ...((roadFeatures.find(feature => feature.properties?.name?.includes("Main Access Road"))?.geometry?.coordinates as Position[] | undefined) ?? []),
    ...(((roadFeatures.find(feature => feature.properties?.name?.includes("Academic Spine"))?.geometry?.coordinates as Position[] | undefined) ?? []).slice(1, 3)),
    selected.point,
  ] : [];

  function choose(place: MapPlace) { setSelected(place); setRouteOpen(false); }
  function featurePoints(feature: Feature) { return (feature.geometry!.coordinates as Position[]).map(p => project(p).join(",")).join(" "); }
  function polygonPoints(feature: Feature) { return ((feature.geometry!.coordinates as Position[][][])[0]).map(p => project(p).join(",")).join(" "); }

  return <main className="campus-map-page">
    <header className="campus-map-header"><Link href="/explore" className="campus-map-back"><FiArrowLeft/><span>Back to campus</span></Link><div><span className="campus-map-kicker">FUTO LIFE&nbsp; / &nbsp;WORLD NAVIGATION</span><h1>{selected?.name ?? "Campus navigation"}</h1></div><span className="campus-map-university">Federal University of Technology, Owerri</span></header>
    <div className="campus-map-mobile-search"><label><FiSearch/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search buildings, hostels and places" aria-label="Search campus places"/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><FiX/></button>}</label></div>
    <div className={`campus-map-layout${routeOpen?" route-open":""}`}>
      <section className="campus-map-visual" aria-label="Provisional FUTO map">
        <svg className="campus-map-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Illustrative campus map based on available campus GIS lines and building outlines">
          <defs><pattern id="campus-grain" width="58" height="56" patternUnits="userSpaceOnUse"><circle cx="11" cy="17" r="2"/><circle cx="43" cy="38" r="1.5"/><path d="M0 52 Q20 46 58 49"/></pattern><filter id="map-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity=".24"/></filter></defs>
          <rect width={w} height={h} fill="#254331"/><path d="M0 0H520L612 640H0Z" fill="#2b4a35"/><path d="M670 0H1000V640H705Z" fill="#1e3b2b"/><rect width={w} height={h} fill="url(#campus-grain)" opacity=".3"/>
          {Array.from({length:10},(_,i)=><path key={i} d={`M${-30+i*5} ${40+i*57} C220 ${-40+i*59},520 ${160+i*31},1040 ${20+i*61}`} fill="none" stroke="#78906b" strokeOpacity=".19" strokeWidth="1.4"/>)}
          <text x="92" y="188" className="map-land-label">CAMPUS WOODLAND</text><text x="744" y="570" className="map-land-label">CAMPUS GROUNDS</text>
          {roadFeatures.map((road,i)=><g key={road.id??i}><polyline points={featurePoints(road)} fill="none" stroke="#152a20" strokeWidth="27" strokeLinecap="round" strokeLinejoin="round"/><polyline points={featurePoints(road)} fill="none" stroke="#b5b69f" strokeWidth="21" strokeLinecap="round" strokeLinejoin="round"/><polyline points={featurePoints(road)} fill="none" stroke="#667363" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"/><polyline points={featurePoints(road)} fill="none" stroke="#ddd7bc" strokeWidth="1.8" strokeDasharray="10 11" strokeLinecap="round"/></g>)}
          {geo?.features.filter(f=>f.geometry?.type==="Polygon").map((building,i)=><polygon key={building.id??i} points={polygonPoints(building)} fill="#d1bea0" stroke="#e8d5b2" strokeWidth="2" filter="url(#map-shadow)"/>)}
          {places.find(place=>/main gate/i.test(place.name))?.point&&<g className="campus-map-start-marker"><circle cx={project(places.find(place=>/main gate/i.test(place.name))!.point!)[0]-18} cy={project(places.find(place=>/main gate/i.test(place.name))!.point!)[1]-7} r="8" fill="#8ed5a7" stroke="#20372a" strokeWidth="3"/><text x={project(places.find(place=>/main gate/i.test(place.name))!.point!)[0]-34} y={project(places.find(place=>/main gate/i.test(place.name))!.point!)[1]-19}>START</text></g>}
          {places.filter(place=>place.point).map((place,i)=>{const [x,y]=project(place.point!); return <g key={`${place.name}-${i}`} className={`campus-map-pin${selected?.name===place.name?" selected":""}`} onClick={()=>choose(place)} role="button" tabIndex={0} aria-label={`Select ${place.name}`} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(place);}}}><circle cx={x} cy={y} r={selected?.name===place.name?13:9} fill={selected?.name===place.name?"#f5c943":"#eef0dc"} stroke="#20372a" strokeWidth="3"/><text x={x+15} y={y+5}>{place.name}</text></g>})}
          {selected?.point&&<g className="campus-map-selected"><circle cx={project(selected.point)[0]} cy={project(selected.point)[1]} r="22" fill="#f5c943" fillOpacity=".19"/><circle cx={project(selected.point)[0]} cy={project(selected.point)[1]} r="4" fill="#f5c943"/>}</g>}
          {routeOpen&&previewCoordinates.length>1&&<polyline className="campus-map-route" points={previewCoordinates.map(point=>project(point).join(",")).join(" ")} fill="none" stroke="#f5c943" strokeWidth="6" strokeDasharray="12 9" strokeLinecap="round" strokeLinejoin="round"/>}
        </svg>
        <div className="campus-map-compass"><span>↑</span><b>N</b></div><div className="campus-map-legend"><span><i className="you-dot"/>Start</span><span><i className="place-dot"/>Places</span>{routeOpen&&<span>Illustrative route</span>}</div>
        <span className="campus-map-disclaimer">Illustrative map · Locations are provisional</span>
      </section>
      <aside className="campus-map-panel">
        {!selected&&!searchMiss&&<><div className="campus-directory-head"><h2>Campus directory</h2><label className="campus-map-search"><FiSearch/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search buildings, hostels and places" aria-label="Search campus places"/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><FiX/></button>}</label><div className="campus-category-list">{categories.map(item=><button key={item} className={category===item?"active":""} onClick={()=>setCategory(item)}>{item}</button>)}</div><span className="campus-map-count">{query?visible.length:locations.length||mappedCount} LISTED PLACES&nbsp; / &nbsp;{mappedCount} MAPPED</span></div><div className="campus-directory-list">{visible.map(place=><button key={place.name} className="campus-directory-row" onClick={()=>choose(place)}><FiMapPin/><span><b>{place.name}</b><small>{place.category} · {place.point?"On map":"Position not confirmed"}</small></span><FiArrowRight/></button>)}{!visible.length&&<p className="campus-map-muted">No mapped places match this category.</p>}</div><p className="campus-map-footnote">Map geometry comes from provisional campus GIS and plan traces. Unmapped places remain searchable but cannot show directions.</p><button className="campus-map-primary" disabled={!visible.length} onClick={()=>{choose(visible[0]);setRouteOpen(true)}}>Preview directions <FiArrowRight/></button></>}
        {searchMiss&&<><div className="campus-directory-head"><label className="campus-map-search"><FiSearch/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search campus places"/><button onClick={()=>setQuery("")} aria-label="Clear search"><FiX/></button></label><span className="campus-map-count">SEARCH RESULTS</span><h2 className="campus-map-result-title">No places found</h2><p className="campus-map-muted">No matches for “{query}”. Try another spelling, a building name or a campus landmark.</p></div><div className="campus-map-suggestion"><b>Looking for the library?</b><p>Main Library is listed as an academic place on the campus map.</p></div><button className="campus-map-primary" onClick={()=>{const match=places.find(p=>/main library/i.test(p.name));if(match){setQuery("");choose(match)}}}>Try Main Library <FiArrowRight/></button><button className="campus-map-secondary" onClick={()=>setQuery("")}>Clear search</button><p className="campus-map-footnote">Search all listed places. Only mapped places support route previews.</p></>}
        {selected&&!routeOpen&&<><span className="campus-map-count">{selected.category.toUpperCase()}&nbsp; / &nbsp;{selected.point?"ON MAP":"POSITION NEEDED"}</span><h2 className="campus-map-place-title">{selected.name}</h2><p className="campus-map-muted">Find {selected.name} on the campus map and preview an illustrative route from your position.</p><div className="campus-map-detail-card"><small>Category</small><b>{selected.category}</b><small>Map status</small><b>{selected.point?"Mapped place":"Position not confirmed"}</b></div><h3>Before you go</h3><p className="campus-map-muted">Check opening hours and accessibility with the university before visiting.</p><div className="campus-map-notice">Illustrative route only. Not verified walking directions.</div><button className="campus-map-primary" disabled={!selected.point} onClick={()=>setRouteOpen(true)}>Preview directions <FiArrowRight/></button><button className="campus-map-secondary" onClick={()=>setSelected(null)}>Back to directory</button></>}
        {selected&&routeOpen&&<><label className="campus-map-search"><FiSearch/><input value={query||selected.name} onChange={e=>setQuery(e.target.value)} aria-label="Search campus places"/></label><span className="campus-map-count">ROUTE PREVIEW</span><h2 className="campus-map-place-title">{selected.name}</h2><p className="campus-map-muted">Walking route · illustrative</p><div className="campus-route-steps"><div><b>01</b><span>Start near the Main Gate (provisional)</span></div><div><b>02</b><span>Follow the mapped campus access road</span></div><div><b>03</b><span>Continue toward {selected.name}</span></div></div><p className="campus-map-footnote">Preview only. Not verified walking directions.</p><button className="campus-map-secondary" onClick={()=>setRouteOpen(false)}>Clear route</button></>}
      </aside>
    </div>
  </main>;
}
