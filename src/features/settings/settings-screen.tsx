"use client";


import { LoadingState, ButtonSpinner } from "@/components/loading-state";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CampusBrand } from "@/features/community/ui";
import { usePreferences, savePreferences, validateProfile, profileFields, profileDetailsFields, getUiPreferences, defaultPreferences, type Preferences } from "./preferences";
import { SettingsContent, settingsTabs, type SettingsTab } from "./settings-content";
import { createClient } from "@/lib/supabase/client";

export function SettingsScreen({ tab = "Profile" }: { tab?: SettingsTab }) {
  const stored = usePreferences();
  const [draft, setDraft] = useState<Preferences | null>(null);
  const value = draft ?? stored;
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const storedRef = useRef(stored);
  storedRef.current = stored;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) throw authError ?? new Error("Sign in to manage settings.");
        const [{ data: profile, error: profileError }, { data: details, error: detailsError }] = await Promise.all([
          supabase.from("profiles").select("display_name,department,member_type,year_of_study,alumni_set,bio,avatar_url").eq("id", user.id).maybeSingle(),
          supabase.from("profile_details").select("hometown,interests,social_link").eq("profile_id", user.id).maybeSingle(),
        ]);
        if (profileError) throw profileError;
        if (detailsError) throw detailsError;
        const remotePrefs = user.user_metadata?.futolife_ui_preferences;
        const avatarName = typeof profile?.avatar_url === "string" ? profile.avatar_url.match(/avatar-([a-z]+)\.webp$/i)?.[1] : null;
        if (active) setDraft({
          ...defaultPreferences,
          ...storedRef.current,
          ...(remotePrefs && typeof remotePrefs === "object" ? remotePrefs : {}),
          ...(profile ? {
            displayName: profile.display_name,
            department: profile.department ?? "",
            year: profile.year_of_study ? `${profile.year_of_study * 100} level` : "",
            memberType: profile.member_type,
            alumniSet: profile.alumni_set ?? "",
            bio: profile.bio ?? "",
            avatar: avatarName ? `${avatarName[0].toUpperCase()}${avatarName.slice(1).toLowerCase()}` : defaultPreferences.avatar,
          } : { displayName: user.email?.split("@")[0] ?? defaultPreferences.displayName }),
          hometown: details?.hometown ?? "",
          interests: details?.interests ?? "",
          socialLink: details?.social_link ?? "",
        } as Preferences);
      } catch (cause) { if (active) setError(cause instanceof Error ? cause.message : "Could not load settings."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  function update<K extends keyof Preferences>(key: K, next: Preferences[K]) {
    setDraft(previous => ({ ...(previous ?? stored), [key]: next }));
    setSaved(false);
    setError("");
  }

  async function save() {
    const issue = validateProfile(value);
    if (issue) { setError(issue); return; }
    setSaving(true); setError(""); setSaved(false);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError ?? new Error("Sign in to save settings.");
      const { data: profile, error: profileReadError } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
      if (profileReadError) throw profileReadError;
      const profileValues = profileFields(value);
      const profileMutation = profile ? supabase.from("profiles").update(profileValues).eq("id", user.id) : supabase.from("profiles").insert({ id: user.id, ...profileValues });
      const { error: profileWriteError } = await profileMutation;
      if (profileWriteError) throw profileWriteError;
      const { data: details, error: detailsReadError } = await supabase.from("profile_details").select("profile_id").eq("profile_id", user.id).maybeSingle();
      if (detailsReadError) throw detailsReadError;
      const detailsValues = profileDetailsFields(value);
      const detailsMutation = details ? supabase.from("profile_details").update(detailsValues).eq("profile_id", user.id) : supabase.from("profile_details").insert({ profile_id: user.id, ...detailsValues });
      const { error: detailsWriteError } = await detailsMutation;
      if (detailsWriteError) throw detailsWriteError;
      const { error: preferencesError } = await supabase.auth.updateUser({ data: { futolife_ui_preferences: getUiPreferences(value) } });
      if (preferencesError) throw preferencesError;
      savePreferences(value); setDraft(null); setSaved(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save settings."); }
    finally { setSaving(false); }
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
          {loading ? <LoadingState label="Loading your settings" /> : <SettingsContent tab={tab} value={value} update={update} />}
          {tab === "Profile" && <Link className="settings-tour-link" href="/tour?from=me">Replay campus tour  ↗</Link>}
          {tab === "Profile" && <div className="settings-resource-links">
            <Link href="/activities">Activities</Link><Link href="/leaderboard">Leaderboard</Link>
            <Link href="/opportunities">Opportunities</Link><Link href="/articles">Articles</Link>
          </div>}
          {error && <p role="alert">{error}</p>}
          <div className={`settings-actions ${tab === "Profile" ? "settings-actions-profile" : ""}`}>
          <button className="community-primary settings-save" onClick={() => void save()} disabled={loading || saving}>{saving ? <ButtonSpinner /> : saved ? "Settings saved ✓" : "Save settings →"}</button>
          {tab === "Profile" && <button className="community-secondary settings-save" onClick={async () => { await createClient().auth.signOut(); window.location.assign("/"); }}>Sign out</button>}
          </div>
          <span role="status" className="sr-only">{saved ? "Settings saved to your account." : ""}</span>
        </section>
      </div>
    </div>
  </main>;
}
