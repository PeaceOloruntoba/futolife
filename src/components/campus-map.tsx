"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiMapPin, FiSearch, FiTarget, FiX } from "react-icons/fi";
import type { CampusLocation } from "@/lib/locations";

type Position = [number, number];
type Geometry = { type: "Point"; coordinates: Position } | { type: "LineString"; coordinates: Position[] } | { type: "Polygon"; coordinates: Position[][] };
type Feature = { type: string; id?: string; properties?: { name?: string; category?: string; source?: string; position_type?: string }; geometry?: Geometry };
type CampusGeo = { name?: string; features: Feature[] };
type MapPlace = { name: string; category: string; point: Position | null; geometry?: Feature["geometry"]; confidence: string };
const categories = ["All", "Academic", "Hostels", "Landmarks"];
const bounds = { west: 6.9778, east: 6.9982, south: 5.3794, north: 5.3942 };
const w = 1000, h = 640;
const illustratedRoads = [
  "M-28 468 C115 441 202 382 292 331 S424 284 465 263 S580 270 650 273 S705 226 730 214 S850 160 1030 126",
  "M457 262 C468 335 470 416 505 463 S575 497 663 497 S853 456 1032 410",
  "M316 -18 L284 132 L315 284 L291 342 L252 402 L364 494 L504 455",
  "M562 296 L568 187 L608 128 L681 145 L745 216 L698 280 L679 336 L702 418 L822 441 L930 386",
  "M499 299 L486 385 L559 429 L628 411 L650 329",
  "M277 211 C347 192 405 188 457 218 L492 241",
  "M681 268 L744 255 L821 271 L888 227",
  "M110 430 L149 510 M585 429 L575 544 M865 204 L870 88",
];
const buildingClusters = [
  [[296,207],[319,211],[340,215],[297,229],[320,232],[342,236]],
  [[470,212],[494,218],[518,224],[476,234],[500,240],[523,246]],
  [[554,167],[577,171],[602,176],[557,191],[582,196],[606,201]],
  [[356,317],[378,321],[401,326],[352,341],[377,346],[402,350]],
  [[426,333],[450,337],[474,342],[421,357],[446,362],[470,367]],
  [[614,326],[638,331],[661,336],[608,351],[632,357],[656,362]],
  [[712,317],[738,322],[762,327],[708,343],[733,348],[758,353]],
  [[332,432],[356,436],[380,441],[326,451],[351,456],[376,461]],
  [[680,420],[706,424],[731,430],[676,442],[702,447],[728,452]],
  [[818,280],[842,283],[866,286],[814,298],[838,301],[862,304]],
];
function project([lon, lat]: Position) {
  const x = (lon - bounds.west) / (bounds.east - bounds.west) * w;
  const y = (bounds.north - lat) / (bounds.north - bounds.south) * h;
  return [x, y] as const;
}
function mapAnchor(name: string): Position | null {
  if (/main gate/i.test(name)) return [160, 376];
  if (/football roundabout/i.test(name)) return [732, 222];
  if (/senate building/i.test(name)) return [640, 300];
  if (/main library/i.test(name)) return [526, 230];
  if (/seet complex/i.test(name)) return [435, 372];
  return null;
}
function nameMatch(a: string, b: string) { return a.toLowerCase().replace(/futo|the|building|complex|\s+/g, "").includes(b.toLowerCase().replace(/futo|the|building|complex|\s+/g, "")) || b.toLowerCase().replace(/futo|the|building|complex|\s+/g, "").includes(a.toLowerCase().replace(/futo|the|building|complex|\s+/g, "")); }
function categoryLabel(category: string) {
  if (/entrance|landmark|roundabout/i.test(category)) return "Landmark";
  return category.replace(/[-_]+/g, " ").replace(/\b\w/g, character => character.toUpperCase());
}
function isMapped(place: MapPlace) {
  return Boolean(place.geometry) || Boolean(
    place.point
    && place.point[0] >= bounds.west
    && place.point[0] <= bounds.east
    && place.point[1] >= bounds.south
    && place.point[1] <= bounds.north,
  );
}

export function CampusMap() {
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [geo, setGeo] = useState<CampusGeo | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<MapPlace | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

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
      const ring = geometry.type === "Polygon" ? geometry.coordinates[0] : null;
      const point = geometry.type === "Point" ? geometry.coordinates : ring?.reduce((acc, p) => [acc[0] + p[0] / ring.length, acc[1] + p[1] / ring.length] as Position, [0, 0] as Position) ?? null;
      const record = locations.find(item => nameMatch(item.name, f.properties!.name!));
      return { name: record?.name ?? f.properties!.name!, category: record?.category ?? f.properties?.category ?? (f.properties?.name?.includes("Gate") || f.properties?.name?.includes("Roundabout") ? "Landmark" : "Academic"), point, geometry, confidence: "Provisional map data" };
    });
    const unplaced = locations.filter(location => !mapped.some(place => nameMatch(place.name, location.name))).map(location => ({ name: location.name, category: location.category, point: typeof location.longitude === "number" && typeof location.latitude === "number" ? [location.longitude, location.latitude] as Position : null, geometry: undefined, confidence: "Position not confirmed" }));
    return [...mapped, ...unplaced];
  }, [geo, locations]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return places.filter(place => (!term || `${place.name} ${place.category}`.toLowerCase().includes(term)) && (category === "All" || (category === "Landmarks" ? /gate|roundabout|landmark/i.test(`${place.name} ${place.category}`) : category === "Hostels" ? /hostel/i.test(`${place.name} ${place.category}`) : /academic|library|seet|senate/i.test(`${place.name} ${place.category}`)))).sort((a,b)=>Number(!/main library/i.test(a.name))-Number(!/main library/i.test(b.name)));
  }, [places, query, category]);
  const mappedCount = places.filter(isMapped).length;
  const searchMiss = Boolean(query.trim()) && visible.length === 0;
  const librarySuggestion = searchMiss && /lib(?:rary|arry)|libary/i.test(query);
  const matchingMappedCount = visible.filter(isMapped).length;
  const previewPoints = selected?.point ? [[238, 340], [322, 310], [406, 290], [460, 278], mapAnchor(selected.name) ?? project(selected.point)] as Position[] : [];

  function choose(place: MapPlace) { setSelected(place); setRouteOpen(false); }
  return <main className={`campus-map-page${searchMiss?" search-miss":""}`}>
    <header className="campus-map-header">{selected||searchMiss?<button className="campus-map-back" onClick={()=>{setSelected(null);setRouteOpen(false);if(searchMiss)setQuery("");}}><FiArrowLeft/><span>Back to directory</span></button>:<Link href="/explore" className="campus-map-back"><FiArrowLeft/><span>Back to campus</span></Link>}<div><span className="campus-map-kicker">FUTO LIFE&nbsp; / &nbsp;WORLD NAVIGATION</span><h1>{selected?.name ?? "Campus navigation"}</h1></div><span className="campus-map-university">Federal University of Technology, Owerri</span></header>
    <div className="campus-map-mobile-search"><label><FiSearch/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search buildings, hostels and places" aria-label="Search campus places"/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><FiX/></button>}</label></div>
    <div className={`campus-map-layout${routeOpen?" route-open":""}`}>
      <section className="campus-map-visual" aria-label="Provisional FUTO map">
        <svg className="campus-map-svg" style={{transform:`scale(${zoom})`}} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Illustrative campus map based on provisional campus road traces and locations">
          <defs><pattern id="campus-grain" width="58" height="56" patternUnits="userSpaceOnUse"><circle cx="11" cy="17" r="2"/><circle cx="43" cy="38" r="1.5"/><path d="M0 52 Q20 46 58 49"/></pattern><filter id="map-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity=".24"/></filter></defs>
          <rect width={w} height={h} fill="#203a2b"/><path d="M0 0H520L612 640H0Z" fill="#294633"/><path d="M670 0H1000V640H705Z" fill="#1c3829"/><path d="M0 0H1000V640H0Z" fill="url(#campus-grain)" opacity=".35"/>
          {Array.from({length:15},(_,i)=><path key={i} d={`M${-45+i*9} ${12+i*39} C205 ${-56+i*47},520 ${145+i*34},1045 ${-25+i*48}`} fill="none" stroke="#839478" strokeOpacity=".16" strokeWidth="1.3"/>)}
          {Array.from({length:100},(_,i)=>{const x=(i*137+37)%1000,y=(i*83+29)%640,r=1.5+(i%4)*.7;return <circle key={`tree-${i}`} cx={x} cy={y} r={r} fill={i%3===0?"#829a70":"#587657"} opacity=".4"/>})}
          <path d="M-40 578 C148 520 279 559 410 584 S670 619 796 567 S966 520 1040 556" fill="none" stroke="#4e7969" strokeWidth="6" opacity=".9"/><path d="M-40 578 C148 520 279 559 410 584 S670 619 796 567 S966 520 1040 556" fill="none" stroke="#8aa99a" strokeWidth="1.5" opacity=".6"/>
          <g className="map-illustrated-roads">{illustratedRoads.map((path,i)=><g key={`illustrated-road-${i}`}><path d={path} fill="none" stroke="#172b20" strokeWidth={i<2?29:10} strokeLinecap="round" strokeLinejoin="round"/><path d={path} fill="none" stroke="#b8b8a1" strokeWidth={i<2?23:6} strokeLinecap="round" strokeLinejoin="round"/><path d={path} fill="none" stroke="#777e6b" strokeWidth={i<2?14:2.2} strokeLinecap="round" strokeLinejoin="round"/>{i<2&&<path d={path} fill="none" stroke="#e1dcc6" strokeWidth="1.6" strokeDasharray="10 11" strokeLinecap="round"/>}</g>)}</g>
          <g className="map-building-blocks">{buildingClusters.flatMap((cluster,clusterIndex)=>cluster.map(([x,y],i)=><rect key={`block-${clusterIndex}-${i}`} x={x} y={y} width={i%3===1?18:16} height={i%2?10:12} rx="1.5" transform={`rotate(${(i%4-1)*6} ${x+8} ${y+5})`} fill={i%2?"#82917a":"#b6a68d"} stroke="#334638" strokeWidth="2"/>))}</g>
          <g transform="translate(778 380) rotate(11)"><rect width="84" height="68" rx="12" fill="#586f48" stroke="#91a77a" strokeWidth="2"/><rect x="8" y="8" width="68" height="52" rx="7" fill="none" stroke="#a9b894" strokeWidth="1.5"/><path d="M42 8V60M8 34H76M42 27a7 7 0 1 0 0 14a7 7 0 1 0 0-14" fill="none" stroke="#a9b894" strokeWidth="1.3"/></g>
          <text x="96" y="150" className="map-land-label">CAMPUS WOODLAND</text><text x="735" y="500" className="map-land-label">RECREATION GROUNDS</text>
          <g className="campus-map-you"><circle cx="238" cy="340" r="8" fill="#8ed5a7" stroke="#20372a" strokeWidth="3"/><text x="252" y="358">You</text></g>
          {places.filter(place=>place.point&&mapAnchor(place.name)).map((place,i)=>{const [x,y]=mapAnchor(place.name)!; return <g key={`${place.name}-${i}`} className={`campus-map-pin${selected?.name===place.name?" selected":""}`} onClick={()=>choose(place)} role="button" tabIndex={0} aria-label={`Select ${place.name}`} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(place);}}}><circle cx={x} cy={y} r={selected?.name===place.name?11:8} fill={selected?.name===place.name?"#f5c943":/main library/i.test(place.name)?"#f5c943":"#eef0dc"} stroke="#20372a" strokeWidth="3"/><text x={x+15} y={y+5}>{place.name.replace(/^FUTO\s+/i,"")}</text></g>})}
          {routeOpen&&previewPoints.length>1&&<polyline className="campus-map-route" points={previewPoints.map(point=>point.join(",")).join(" ")} fill="none" stroke="#f5c943" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>}
        </svg>
        <div className="campus-map-compass"><span>↑</span><b>N</b></div><div className="campus-map-controls"><button aria-label="Zoom in" onClick={()=>setZoom(value=>Math.min(1.8,value+.2))}>+</button><button aria-label="Zoom out" onClick={()=>setZoom(value=>Math.max(1,value-.2))}>−</button><button aria-label="Reset map view" onClick={()=>setZoom(1)}><FiTarget/></button></div><div className="campus-map-legend"><span><i className="you-dot"/>You</span><span><i className="place-dot"/>Places</span>{routeOpen&&<span>Preview route</span>}</div>
        <span className="campus-map-disclaimer">Illustrative map · Locations are provisional</span>
      </section>
      <aside className="campus-map-panel">
        {!selected&&!searchMiss&&<><div className="campus-directory-head"><h2>Campus directory</h2><label className="campus-map-search"><FiSearch/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search buildings, hostels and places" aria-label="Search campus places"/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><FiX/></button>}</label><div className="campus-category-list">{categories.map(item=><button key={item} className={category===item?"active":""} onClick={()=>setCategory(item)}>{item}</button>)}</div><span className="campus-map-count">{query?`${visible.length} ${visible.length===1?"MATCH":"MATCHES"} / ${visible.length===1?"":`${matchingMappedCount} `}ON MAP`:`${locations.length||mappedCount} LISTED PLACES / ${mappedCount} MAPPED`}</span></div><div className="campus-directory-list">{visible.map(place=><button key={place.name} className="campus-directory-row" onClick={()=>choose(place)}><FiMapPin/><span><b>{place.name}</b><small>{categoryLabel(place.category)} · {isMapped(place)?"On map":"Position not confirmed"}</small></span><FiArrowRight/></button>)}{!visible.length&&<p className="campus-map-muted">No mapped places match this category.</p>}</div><p className="campus-map-footnote">{query?<span className="campus-map-query-footnote">Matches include confirmed and unconfirmed places.</span>:<><span className="campus-map-desktop-footnote">Map geometry comes from provisional campus GIS and plan traces. Unmapped places remain searchable but cannot show directions.</span><span className="campus-map-mobile-footnote">Illustrative map · Locations are provisional</span></>}</p><button className="campus-map-primary" disabled={!visible.length||!isMapped(visible[0])} onClick={()=>{choose(visible[0]);setRouteOpen(true)}}>Preview directions <FiArrowRight/></button></>}
        {searchMiss&&<><div className="campus-directory-head"><label className="campus-map-search"><FiSearch/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search campus places"/><button onClick={()=>setQuery("")} aria-label="Clear search"><FiX/></button></label><span className="campus-map-count">SEARCH RESULTS</span><h2 className="campus-map-result-title">No places found</h2><p className="campus-map-muted">No matches for “{query}”. Try another spelling, a building name or a campus landmark.</p></div>{librarySuggestion&&<><div className="campus-map-suggestion"><b>Looking for the library?</b><p>Main Library is listed as an academic place on the campus map.</p></div><button className="campus-map-primary" onClick={()=>{const match=places.find(p=>/main library/i.test(p.name));if(match){setQuery("");choose(match)}}}>Try Main Library <FiArrowRight/></button></>}<button className="campus-map-secondary" onClick={()=>setQuery("")}>Clear search</button><p className="campus-map-footnote">Search all listed places. Only mapped places support route previews.</p></>}
        {selected&&!routeOpen&&<><span className="campus-map-count">{categoryLabel(selected.category).toUpperCase()}&nbsp; / &nbsp;{isMapped(selected)?"ON MAP":"POSITION NEEDED"}</span><h2 className="campus-map-place-title">{selected.name}</h2><p className="campus-map-muted">Find {selected.name} on the campus map and preview an illustrative route from your position.</p><div className="campus-map-detail-card"><small>Category</small><b>{categoryLabel(selected.category)}</b><small>Map status</small><b>{isMapped(selected)?"Mapped place":"Position not confirmed"}</b></div><h3>Before you go</h3><p className="campus-map-muted">Check opening hours and accessibility with the university before visiting.</p><div className="campus-map-notice">Illustrative route only. Not verified walking directions.</div><button className="campus-map-primary" disabled={!isMapped(selected)} onClick={()=>setRouteOpen(true)}>Preview directions <FiArrowRight/></button></>}
        {selected&&routeOpen&&<><label className="campus-map-search"><FiSearch/><input value={query||selected.name} onChange={e=>setQuery(e.target.value)} aria-label="Search campus places"/></label><span className="campus-map-count">ROUTE PREVIEW</span><h2 className="campus-map-place-title">{selected.name}</h2><p className="campus-map-muted">Walking route · illustrative</p><div className="campus-route-steps"><div><b>01</b><span>Start from your position</span></div><div><b>02</b><span>Follow the campus road east</span></div><div><b>03</b><span>Turn toward {selected.name}</span></div></div><p className="campus-map-footnote">Preview only. Not verified walking directions.</p><button className="campus-map-secondary" onClick={()=>setRouteOpen(false)}>Clear route</button></>}
      </aside>
    </div>
  </main>;
}
