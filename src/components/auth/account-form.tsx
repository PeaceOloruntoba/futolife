"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { SignupFields, signupProfile } from "@/components/auth/signup-fields";
import { createClient } from "@/lib/supabase/client";

export function AccountForm({ mode, next = "/explore", initialError = "" }: { mode: "login" | "signup"; next?: string; initialError?: string }) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const form = new FormData(event.currentTarget);
      const supabase = createClient();
      const email = String(form.get("email")).trim();
      const password = String(form.get("password"));
      if (mode === "signup") {
        const profile = signupProfile(form);
        const { data, error: authError } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`, data: profile },
        });
        if (authError) throw authError;
        if (data.session) {
          if (!data.user) throw new Error("Could not load the new account. Please try signing in.");
          const { error: profileError } = await supabase.from("profiles").upsert({
            id: data.user.id, display_name: profile.display_name, member_type: profile.member_type,
            department: profile.department, year_of_study: profile.year_of_study, alumni_set: profile.alumni_set,
          }, { onConflict: "id", ignoreDuplicates: true });
          if (profileError) throw profileError;
          window.location.assign(`/auth/callback?next=${encodeURIComponent(next)}`);
        }
        else setNotice("Check your email to confirm your account. We’ll finish setting up your profile when you return.");
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        const { data: profile, error: profileError } = await supabase.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
        if (profileError) throw profileError;
        window.location.assign(profile ? next : `/onboarding?next=${encodeURIComponent(next)}`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account access failed. Please try again.");
    } finally { setBusy(false); }
  }
  return (
    <>
      <p className="auth-kicker">Account access</p>
      <h1>Welcome to FUTO LIFE</h1>
      <p className="auth-intro">Welcome back, Owerri’s finest.</p>
      <nav className="auth-tabs" aria-label="Account screens">
        <Link className={mode === "login" ? "selected" : ""} href="/auth/login">Sign in</Link>
        <Link className={mode === "signup" ? "selected" : ""} href="/auth/signup">Create account</Link>
      </nav>
      <form className="auth-form" onSubmit={submit}>
        <label>Email<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" placeholder="••••••••••••" autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label>
        {mode === "signup" && <SignupFields />}
        <button className="auth-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account →" : "Enter Campus →"}</button>
        <button className="auth-secondary" type="button" disabled={busy} onClick={async () => {
          setBusy(true); setError("");
          try { const { error: oauthError } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } }); if (oauthError) throw oauthError; }
          catch (cause) { setError(cause instanceof Error ? cause.message : "Google sign-in failed."); setBusy(false); }
        }}>G &nbsp; Continue with Google</button>
        {error && <p className="auth-notice" role="alert">{error}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
      </form>
      <div className="auth-footnote">FUTO Life · Federal University of Technology, Owerri</div>
      {mode === "login" && <Link className="auth-text-link" href="/auth/forgot-password">Forgot password?</Link>}
    </>
  );
}
