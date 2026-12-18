"use client";

import { useState } from "react";
import Link from "next/link";
import { CodeInput } from "@/components/auth/code-input";

export function MessageForm({ kind }: { kind: "verify" | "forgot" | "reset" }) {
  const [notice, setNotice] = useState("");
  const content = {
    verify: ["Check your school email", "Enter the 6-digit code sent to your school inbox.", "Verify code →"],
    forgot: ["Forgot your password?", "Enter your school email to request a reset link.", "Send reset link →"],
    reset: ["Reset your password", "Choose a new password for your account.", "Save password →"],
  }[kind];
  return (
    <>
      <p className="auth-kicker">{kind === "verify" ? "Verification / 02 of 03" : "Student access"}</p>
      <h1>{content[0]}</h1><p className="auth-intro">{content[1]}</p>
      <form className="auth-form message-form" onSubmit={(event) => { event.preventDefault(); setNotice("Account recovery and verification are not connected yet."); }}>
        {kind === "verify" ? <CodeInput /> :
          kind === "forgot" ? <label>School email<input type="email" placeholder="chinenye@student.futo.edu.ng" required /></label> :
            <><label>New password<input type="password" required /></label><label>Confirm password<input type="password" required /></label></>}
        <button className="auth-primary" type="submit">{content[2]}</button>
        <Link className="auth-secondary" href="/auth/login">← &nbsp; Back to sign in</Link>
        {notice && <p role="status" className="auth-notice">{notice}</p>}
      </form>
      {kind === "verify" && <p className="auth-intro auth-note">Check your inbox and spam folder for the code or confirmation link.</p>}
    </>
  );
}
