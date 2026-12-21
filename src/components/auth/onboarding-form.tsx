"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type FormEvent } from "react";

type ProfilePreview = {
  display_name?: string; department?: string | null; year_of_study?: number | null; alumni_set?: string | null;
  bio?: string; gender?: string; date_of_birth?: string; dob_visibility?: string; hometown?: string; interests?: string; social_link?: string;
};

function readPreview(): ProfilePreview {
  try { return JSON.parse(sessionStorage.getItem("futolife:signup-preview") ?? "{}"); } catch { return {}; }
}
const subscribe = () => () => {};
const previewSnapshot = () => { try { return sessionStorage.getItem("futolife:signup-preview") ?? "{}"; } catch { return "{}"; } };

export function OnboardingForm() {
  const router = useRouter();
  const initial: ProfilePreview = JSON.parse(useSyncExternalStore(subscribe, previewSnapshot, () => "{}"));
  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try { sessionStorage.setItem("futolife:profile-preview", JSON.stringify({ ...readPreview(), ...data })); } catch { /* Storage may be unavailable. */ }
    router.push("/onboarding/avatar");
  }
  return <>
    <p className="auth-kicker">Onboarding / 01 of 02</p><h1>Make it yours</h1>
    <p className="auth-intro">Add optional profile details now or finish them later.</p>
    <form className="auth-form" onSubmit={next}>
      <label>Display name<input name="display_name" defaultValue={initial.display_name} minLength={2} maxLength={48} /></label>
      <label>Department<input name="department" defaultValue={initial.department ?? ""} maxLength={80} /></label>
      <label>Bio<textarea name="bio" maxLength={280} placeholder="A little about you" /></label>
      <label>Gender (optional)<select name="gender" defaultValue=""><option value="">Prefer not to say</option><option>Male</option><option>Female</option></select></label>
      <label>Date of birth (optional)<input name="date_of_birth" type="date" min="1900-01-01" /></label>
      <label>Birthday visibility<select name="dob_visibility" defaultValue="private"><option value="private">Private</option><option value="friends">Friends</option><option value="public">Public</option></select></label>
      <label>Hometown<input name="hometown" maxLength={100} /></label>
      <label>Interests<input name="interests" maxLength={280} /></label>
      <label>Social link (optional)<input name="social_link" type="url" pattern="https://.+" maxLength={200} placeholder="https://" /></label>
      <button className="auth-primary">Choose avatar →</button>
      <Link className="auth-secondary" href="/onboarding/avatar">Skip details</Link>
    </form>
  </>;
}
