"use client";

import { useState } from "react";
import Link from "next/link";
import { CodeInput } from "@/components/auth/code-input";
import { createClient } from "@/lib/supabase/client";

export function MessageForm({ kind }: { kind: "verify" | "forgot" | "reset" }) {
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const content = {
    verify: ["Check your email", "Enter the 6-digit code sent to your inbox.", "Verify code →"],
    forgot: ["Forgot your password?", "Enter your email to request a reset link.", "Send reset link →"],
    reset: ["Reset your password", "Choose a new password for your account.", "Save password →"],
  }[kind];
  return (
    <>
      <p className="auth-kicker">{kind === "verify" ? "Verification / 02 of 03" : "Student access"}</p>
      <h1>{content[0]}</h1><p className="auth-intro">{content[1]}</p>
      <form className="auth-form message-form" onSubmit={async (event) => {
        event.preventDefault(); setBusy(true); setError(""); setNotice("");
        try {
          const form = new FormData(event.currentTarget);
          const supabase = createClient();
          if (kind === "verify") {
            const email = String(form.get("email") ?? "").trim();
            const token = String(form.get("token") ?? "").trim();
            const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: "signup" });
            if (verifyError) throw verifyError;
            window.location.assign("/auth/callback?next=/explore");
          } else if (kind === "forgot") {
            const email = String(form.get("email") ?? "").trim();
            const { error: requestError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password` });
            if (requestError) throw requestError;
            setNotice("If an account exists for that email, a password reset link is on its way.");
          } else if (kind === "reset") {
            const password = String(form.get("password") ?? "");
            if (password !== String(form.get("confirm_password") ?? "")) throw new Error("Passwords do not match.");
            const { error: updateError } = await supabase.auth.updateUser({ password });
            if (updateError) throw updateError;
            setNotice("Password updated. You can sign in with your new password.");
          }
        } catch (cause) { setError(cause instanceof Error ? cause.message : "Please try again."); }
        finally { setBusy(false); }
      }}>
        {kind === "verify" ? <><label>Email<input name="email" type="email" autoComplete="email" required /></label><CodeInput /></> :
          kind === "forgot" ? <label>Email<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label> :
            <><label>New password<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label><label>Confirm password<input name="confirm_password" type="password" minLength={8} autoComplete="new-password" required /></label></>}
        <button className="auth-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : content[2]}</button>
        {kind === "verify" && <button className="auth-secondary" type="button" disabled={busy} onClick={async (event) => {
          const form = event.currentTarget.form;
          const email = String((form ? new FormData(form) : new FormData()).get("email") ?? "").trim();
          if (!email) { setError("Enter your email address first."); return; }
          setBusy(true); setError(""); setNotice("");
          try { const { error: resendError } = await createClient().auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } }); if (resendError) throw resendError; setNotice("If the address is awaiting confirmation, a new code has been sent."); }
          catch (cause) { setError(cause instanceof Error ? cause.message : "Could not resend the code."); }
          finally { setBusy(false); }
        }}>Resend verification code</button>}
        <Link className="auth-secondary" href="/auth/login">← &nbsp; Back to sign in</Link>
        {notice && <p role="status" className="auth-notice">{notice}</p>}
        {error && <p role="alert" className="auth-notice">{error}</p>}
      </form>
      {kind === "verify" && <p className="auth-intro auth-note">Check your inbox and spam folder for the code or confirmation link.</p>}
    </>
  );
}
