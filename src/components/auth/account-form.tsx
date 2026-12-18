"use client";

import Link from "next/link";
import { useState } from "react";

export function AccountForm({ mode }: { mode: "login" | "signup" }) {
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState(false);
  return (
    <>
      <p className="auth-kicker">Student access</p>
      <h1>Welcome to FUTO LIFE</h1>
      <p className="auth-intro">Welcome back, Owerri’s finest.</p>
      <nav className="auth-tabs" aria-label="Account screens">
        <Link className={mode === "login" ? "selected" : ""} href="/auth/login">Sign in</Link>
        <Link className={mode === "signup" ? "selected" : ""} href="/auth/signup">Create account</Link>
      </nav>
      <form className="auth-form" onSubmit={(event) => { event.preventDefault(); setNotice("Account access is not connected yet."); }}>
        <label className={emailError ? "auth-field-error" : ""}>School email
          <input type="email" placeholder="chinenye@student.futo.edu.ng" autoComplete="email" required
            value={email} onChange={(event) => { setEmail(event.target.value); setEmailError(false); }}
            onBlur={() => setEmailError(Boolean(email) && !email.toLowerCase().endsWith("@student.futo.edu.ng"))}
            aria-invalid={emailError} />
        </label>
        <label>Matric number<input placeholder="2023 / 019421" required /></label>
        <label>Password<input type="password" placeholder="••••••••••••" autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label>
        <p className={emailError ? "auth-hint auth-error-text" : "auth-hint"}>{emailError ? "Use your FUTO school email to continue." : "✓   Verify as FUTO student"}</p>
        <button className="auth-primary" type="submit">Enter Campus &nbsp;→</button>
        <button className="auth-secondary" type="button" onClick={() => setNotice("Google sign-in is not connected yet.")}>G &nbsp; Continue with Google</button>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
      </form>
      <div className="auth-footnote">Student-only access · Federal University of Technology, Owerri</div>
      {mode === "login" && <Link className="auth-text-link" href="/auth/forgot-password">Forgot password?</Link>}
    </>
  );
}
