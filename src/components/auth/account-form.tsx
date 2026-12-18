"use client";

import Link from "next/link";
import { useState } from "react";
import { SignupFields } from "@/components/auth/signup-fields";

export function AccountForm({ mode }: { mode: "login" | "signup" }) {
  const [notice, setNotice] = useState("");
  return (
    <>
      <p className="auth-kicker">Account access</p>
      <h1>Welcome to FUTO LIFE</h1>
      <p className="auth-intro">Welcome back, Owerri’s finest.</p>
      <nav className="auth-tabs" aria-label="Account screens">
        <Link className={mode === "login" ? "selected" : ""} href="/auth/login">Sign in</Link>
        <Link className={mode === "signup" ? "selected" : ""} href="/auth/signup">Create account</Link>
      </nav>
      <form className="auth-form" onSubmit={(event) => { event.preventDefault(); setNotice("Account access is not connected yet."); }}>
        <label>Email<input type="email" placeholder="you@example.com" autoComplete="email" required /></label>
        <label>Password<input type="password" placeholder="••••••••••••" autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label>
        {mode === "signup" && <SignupFields />}
        <button className="auth-primary" type="submit">Enter Campus &nbsp;→</button>
        <button className="auth-secondary" type="button" onClick={() => setNotice("Google sign-in is not connected yet.")}>G &nbsp; Continue with Google</button>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
      </form>
      <div className="auth-footnote">FUTO Life · Federal University of Technology, Owerri</div>
      {mode === "login" && <Link className="auth-text-link" href="/auth/forgot-password">Forgot password?</Link>}
    </>
  );
}
