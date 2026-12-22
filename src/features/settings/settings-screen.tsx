"use client";

import Link from "next/link";
import { useState } from "react";
import { CampusBrand } from "@/features/community/ui";
import { usePreferences, savePreferences, validateProfile, type Preferences } from "./preferences";
import { SettingsContent, settingsTabs, type SettingsTab } from "./settings-content";
import { createClient } from "@/lib/supabase/client";

export function SettingsScreen({ tab = "Profile" }: { tab?: SettingsTab }) {
  const stored = usePreferences();
  const [draft, setDraft] = useState<Preferences | null>(null);
  const value = draft ?? stored;
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function update<K extends keyof Preferences>(key: K, next: Preferences[K]) {
    setDraft(previous => ({ ...(previous ?? stored), [key]: next }));
    setSaved(false);
    setError("");
  }

  return <main className="settings-scene">
    <CampusBrand />
    <div className="settings-dialog">
      <div className="settings-title"><div><p className="community-kicker">06  /  Player preferences</p><h1>Settings</h1></div>
        <Link className="settings-close" href="/explore" aria-label="Close settings">×</Link></div>
      <div className="settings-layout">
        <nav className="settings-tabs" aria-label="Settings sections">{settingsTabs.map(item =>
          <Link key={item} href={`/me/${item.toLowerCase()}`} aria-current={item === tab ? "page" : undefined}>{item}</Link>)}</nav>
        <section className="settings-content">
          <SettingsContent tab={tab} value={value} update={update} />
          {tab === "Profile" && <Link className="settings-tour-link" href="/tour?from=me">Replay campus tour  ↗</Link>}
          {tab === "Profile" && <div className="settings-resource-links">
            <Link href="/activities">Activities</Link><Link href="/leaderboard">Leaderboard</Link>
            <Link href="/opportunities">Opportunities</Link><Link href="/articles">Articles</Link>
          </div>}
          {tab === "Profile" && <button className="community-secondary settings-save" onClick={async () => { await createClient().auth.signOut(); window.location.assign("/"); }}>Sign out</button>}
          {error && <p role="alert">{error}</p>}
          <button className="community-primary settings-save" onClick={() => {
            const issue = validateProfile(value);
            if (issue) { setError(issue); return; }
            savePreferences(value); setDraft(null); setSaved(true);
          }}>{saved ? "Preferences saved ✓" : "Save preferences →"}</button>
          <span role="status" className="sr-only">{saved ? "Preferences saved on this device." : ""}</span>
        </section>
      </div>
    </div>
  </main>;
}
