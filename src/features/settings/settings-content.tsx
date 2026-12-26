"use client";

import Image from "next/image";
import { useState } from "react";
import { Avatar, Choice, Toggle } from "@/features/community/ui";
import { NotificationCenter } from "./notification-center";
import type { Preferences } from "./preferences";

type ContentProps = { value: Preferences; update: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void };
export const settingsTabs = ["Profile", "Controls", "Graphics", "Audio", "Privacy", "Notifications"] as const;
export type SettingsTab = typeof settingsTabs[number];

const headings: Record<SettingsTab, [string, string]> = {
  Profile: ["Your campus profile", "Make it easy for classmates to find you."],
  Controls: ["Movement & camera", "Make free roam feel right for you."],
  Graphics: ["Graphics quality", "Choose how detailed campus looks."],
  Audio: ["Campus audio", "Pick the sound of your campus."],
  Privacy: ["Privacy controls", "Choose who sees your status and location."],
  Notifications: ["Your notifications", "Choose what you want to hear about."],
};

function ProfileFields({ value, update }: ContentProps) {
  const [editing, setEditing] = useState<"displayName" | "department" | "year" | "avatar" | null>(null);
  const fields = [["displayName", "Display name"], ["department", "Department"], ["year", "Year"]] as const;
  return <>
    <button className="settings-person" onClick={() => setEditing(editing === "avatar" ? null : "avatar")} type="button">
      <Avatar name={value.avatar} size={69} /><span><strong>{value.displayName}</strong><small>✓  Campus profile · Change avatar</small></span>
    </button>
    {editing === "avatar" && <div className="avatar-options">{["Chinenye", "Tobi", "Amaka", "Emeka", "Adaeze", "Kelechi"].map(name => <button key={name} aria-label={name} aria-pressed={value.avatar === name} onClick={() => { update("avatar", name); setEditing(null); }}><Avatar name={name} /></button>)}</div>}
    <div className="profile-fields">{fields.map(([key, label]) => <div key={key}>
      {editing === key ? key === "year" ? <label>Year<select autoFocus value={value.year} onChange={event => { update("year", event.target.value); setEditing(null); }}>
        <option value="">Not specified</option>{[1,2,3,4,5,6,7].map(y => <option key={y} value={`${y * 100} level`}>{y * 100} level</option>)}</select></label> :
        <label>{label}<input autoFocus maxLength={key === "displayName" ? 48 : 80} value={value[key]} onChange={event => update(key, event.target.value)} onBlur={() => setEditing(null)} onKeyDown={event => { if (event.key === "Enter") setEditing(null); }} /></label> :
        <button type="button" onClick={() => setEditing(key)}>{label}  /  {value[key]}</button>}
    </div>)}</div>
    <details className="profile-extra">
      <summary>More profile details</summary>
      <label>Community type<select value={value.memberType} onChange={e => update("memberType", e.target.value)}>
        <option value="student">Current student</option><option value="alumni">Alumni</option><option value="visitor">Visitor</option>
      </select></label>
      {value.memberType === "alumni" && <label>Alumni set<input value={value.alumniSet} placeholder="24/25" onChange={e => update("alumniSet", e.target.value)} /></label>}
      {([["bio","Bio",280],["hometown","Hometown",100],["interests","Interests",280],["socialLink","Social link",200]] as const).map(([key,label,max]) =>
        <label key={key}>{label}<input maxLength={max} value={value[key]} onChange={e => update(key, e.target.value)} /></label>)}
    </details>
  </>;
}

function ControlFields({ value, update }: ContentProps) {
  return <>
    <p className="settings-label">Keyboard shortcuts</p>
    <div className="shortcut-keys">{["W", "A", "S", "D", "M", "C"].map(key => <kbd key={key}>{key}</kbd>)}</div>
    <p className="settings-hint">Movement　　　 Map　 Camera</p>
    <Toggle label="Directional controls" checked={value.directional} onChange={v => update("directional", v)} />
    <Toggle label="Double-click movement" checked={value.doubleClick} onChange={v => update("doubleClick", v)} />
    <Toggle label="Screen tint" checked={value.tint} onChange={v => update("tint", v)} />
  </>;
}

const qualityImages = ["/images/landing-background.webp", "/images/library-campus.svg", "/images/campus-map.svg"];
function GraphicsFields({ value, update }: ContentProps) {
  return <>
    <div className="quality-options">{["Low", "Medium", "High"].map((quality, index) =>
      <button key={quality} type="button" aria-pressed={value.quality === quality} onClick={() => update("quality", quality)}>
        <Image src={qualityImages[index]} width={200} height={120} alt="" /><span>{quality}</span>
      </button>)}</div>
    <Toggle label="Light bloom" checked={value.bloom} onChange={v => update("bloom", v)} />
    <Toggle label="Film grain" checked={value.grain} onChange={v => update("grain", v)} />
    <p className="settings-label">Appearance</p>
    <Choice options={["Light", "Dark"]} value={value.theme} onChange={v => update("theme", v)} />
  </>;
}

function AudioFields({ value, update }: ContentProps) {
  return <>
    <div className="audio-options">{["88.5 / FUTO FM", "Quiet piano sound", "Anendlessocean"].map(option =>
      <button key={option} type="button" aria-pressed={value.audio === option} onClick={() => update("audio", option)}>{value.audio === option ? "◉" : "○"}  {option}</button>)}</div>
    <label className="volume-control"><span className="settings-label">Music volume</span>
      <input type="range" min={0} max={100} value={value.volume} onChange={event => update("volume", Number(event.target.value))} />
      <strong>{value.volume}%</strong>
    </label>
  </>;
}

function PrivacyFields({ value, update }: ContentProps) {
  return <>{(["status", "location"] as const).map(key => <div className="privacy-field" key={key}>
    <p className="settings-label">Who can see my {key}?</p>
    <Choice options={["Only friends", "Study groups", "Nobody"]} value={value[key]} onChange={v => update(key, v)} />
  </div>)}</>;
}

function NotificationFields({ value, update }: ContentProps) {
  const fields = [["classReminders", "Night class reminders"], ["announcements", "Campus announcements"]] as const;
  return <>{fields.map(([key, label]) => <Toggle key={key} label={label} checked={value[key]} onChange={v => update(key, v)} />)}</>;
}

export function SettingsContent({ tab, ...props }: ContentProps & { tab: SettingsTab }) {
  const [title, description] = headings[tab];
  return <>
    <p className="community-kicker">Settings  /  {tab}</p><h2>{title}</h2><p className="settings-intro">{description}</p>
    {tab === "Profile" && <ProfileFields {...props} />}
    {tab === "Controls" && <ControlFields {...props} />}
    {tab === "Graphics" && <GraphicsFields {...props} />}
    {tab === "Audio" && <AudioFields {...props} />}
    {tab === "Privacy" && <PrivacyFields {...props} />}
    {tab === "Notifications" && <><NotificationFields {...props} /><NotificationCenter /></>}
  </>;
}
