"use client";


import { LoadingState, ButtonSpinner } from "@/components/loading-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function OnboardingForm({ next = "/explore" }: { next?: string }) {
  const router = useRouter();
  const [initial, setInitial] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { router.replace("/auth/login"); return; }
        const [{ data: profile }, { data: details }] = await Promise.all([
          supabase.from("profiles").select("display_name,department,member_type,year_of_study,alumni_set,bio").eq("id", user.id).maybeSingle(),
          supabase.from("profile_details").select("gender,date_of_birth,dob_visibility,hometown,interests,social_link").eq("profile_id", user.id).maybeSingle(),
        ]);
        if (active) {
          setInitial({
            profile_exists: profile ? "yes" : "no",
            display_name: profile?.display_name ?? user.user_metadata.display_name ?? user.email?.split("@")[0] ?? "",
            department: profile?.department ?? user.user_metadata.department ?? "",
            bio: profile?.bio ?? "", gender: details?.gender ?? "", date_of_birth: details?.date_of_birth ?? "",
            dob_visibility: details?.dob_visibility ?? "private", hometown: details?.hometown ?? "",
            interests: details?.interests ?? "", social_link: details?.social_link ?? "",
          });
          setReady(true);
        }
      } catch (cause) { if (active) { setError(cause instanceof Error ? cause.message : "Could not load your profile."); setReady(true); } }
    })();
    return () => { active = false; };
  }, [router]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const form = new FormData(event.currentTarget);
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError ?? new Error("Sign in to continue.");
      const displayName = String(form.get("display_name") ?? "").trim();
      if (displayName.length < 2) throw new Error("Display name must be at least 2 characters.");
      const values = {
        display_name: displayName,
        department: String(form.get("department") ?? "").trim() || null,
        bio: String(form.get("bio") ?? "").trim() || null,
      };
      const profileMutation = initial.profile_exists === "yes"
        ? supabase.from("profiles").update(values).eq("id", user.id)
        : supabase.from("profiles").insert({
            id: user.id, ...values,
            member_type: ["student", "alumni", "visitor"].includes(user.user_metadata.member_type) ? user.user_metadata.member_type : "student",
            year_of_study: Number.isInteger(user.user_metadata.year_of_study) ? user.user_metadata.year_of_study : null,
            alumni_set: typeof user.user_metadata.alumni_set === "string" ? user.user_metadata.alumni_set : null,
          });
      const { error: profileError } = await profileMutation;
      if (profileError) throw profileError;
      const { error: detailsError } = await supabase.from("profile_details").upsert({
        profile_id: user.id,
        gender: String(form.get("gender") ?? "") || null,
        date_of_birth: String(form.get("date_of_birth") ?? "") || null,
        dob_visibility: String(form.get("dob_visibility") ?? "private"),
        hometown: String(form.get("hometown") ?? "").trim() || null,
        interests: String(form.get("interests") ?? "").trim() || null,
        social_link: String(form.get("social_link") ?? "").trim() || null,
      }, { onConflict: "profile_id" });
      if (detailsError) throw detailsError;
      router.push(`/onboarding/avatar?next=${encodeURIComponent(next)}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save your profile."); }
    finally { setBusy(false); }
  }
  return <>
    <p className="auth-kicker">Onboarding / 01 of 02</p><h1>Make it yours</h1>
    <p className="auth-intro">Add optional profile details now or finish them later.</p>
    {!ready ? <LoadingState label="Loading your profile" /> : <form className="auth-form" onSubmit={save}>
      <label>Display name<input name="display_name" defaultValue={initial.display_name} minLength={2} maxLength={48} required /></label>
      <label>Department<input name="department" defaultValue={initial.department} maxLength={80} /></label>
      <label>Bio<textarea name="bio" defaultValue={initial.bio} maxLength={280} placeholder="A little about you" /></label>
      <label>Gender (optional)<select name="gender" defaultValue={initial.gender}><option value="">Prefer not to say</option><option>Male</option><option>Female</option></select></label>
      <label>Date of birth (optional)<input name="date_of_birth" type="date" min="1900-01-01" defaultValue={initial.date_of_birth} /></label>
      <label>Birthday visibility<select name="dob_visibility" defaultValue={initial.dob_visibility}><option value="private">Private</option><option value="friends">Friends</option><option value="public">Public</option></select></label>
      <label>Hometown<input name="hometown" maxLength={100} defaultValue={initial.hometown} /></label>
      <label>Interests<input name="interests" maxLength={280} defaultValue={initial.interests} /></label>
      <label>Social link (optional)<input name="social_link" type="url" pattern="https://.+" maxLength={200} defaultValue={initial.social_link} placeholder="https://" /></label>
      {error && <p className="auth-notice" role="alert">{error}</p>}
      <button className="auth-primary" disabled={busy} aria-label={busy ? "Saving" : undefined}>{busy ? <ButtonSpinner /> : "Choose avatar →"}</button>
      <Link className="auth-secondary" href={`/onboarding/avatar?next=${encodeURIComponent(next)}`}>Skip details</Link>
    </form>}
  </>;
}
