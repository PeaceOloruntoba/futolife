"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const avatars = ["Chinenye", "Tobi", "Amaka", "Emeka", "Adaeze", "Kelechi"];

export function AvatarPicker({ next = "/explore" }: { next?: string }) {
  const [selected, setSelected] = useState(avatars[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function finish() {
    setBusy(true); setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError ?? new Error("Sign in to continue.");
      const { data: profile, error: profileError } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        const name = String(user.user_metadata.display_name ?? user.email?.split("@")[0] ?? "FUTO Life member").slice(0, 48);
        const { error: insertError } = await supabase.from("profiles").insert({ id: user.id, display_name: name, member_type: ["student", "alumni", "visitor"].includes(user.user_metadata.member_type) ? user.user_metadata.member_type : "student" });
        if (insertError) throw insertError;
      }
      const { error: updateError } = await supabase.from("profiles").update({ avatar_url: `/images/avatar-${selected.toLowerCase()}.webp` }).eq("id", user.id);
      if (updateError) throw updateError;
      router.push(next);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save your avatar."); }
    finally { setBusy(false); }
  }
  return (
    <>
      <h1>Pick your campus look</h1>
      <p className="auth-intro">Choose a student avatar for campus free roam.</p>
      <div className="avatar-grid" role="group" aria-label="Campus avatars">
        {avatars.map((name) => (
          <button key={name} type="button" aria-pressed={selected === name} onClick={() => setSelected(name)}>
            <Image src={`/images/avatar-${name.toLowerCase()}.webp`} alt="" width={130} height={111} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      {error && <p className="auth-notice" role="alert">{error}</p>}
      <button className="auth-primary avatar-continue" type="button" disabled={busy} onClick={finish}>{busy ? "Saving…" : "Let’s go →"}</button>
      <Link className="auth-text-link" href="/explore">Skip for now</Link>
    </>
  );
}
